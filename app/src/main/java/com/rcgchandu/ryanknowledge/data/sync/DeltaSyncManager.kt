package com.rcgchandu.ryanknowledge.data.sync

import android.content.Context
import com.rcgchandu.ryanknowledge.data.content.ContentDatabase
import com.rcgchandu.ryanknowledge.data.content.ContentSeeder
import com.rcgchandu.ryanknowledge.data.content.ManifestFileEntryDto
import com.rcgchandu.ryanknowledge.data.content.MobileManifestDto
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import com.rcgchandu.ryanknowledge.widget.WidgetRefresher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import java.util.UUID
import java.util.concurrent.TimeUnit

class DeltaSyncManager(
    private val context: Context,
    private val contentDb: ContentDatabase,
    private val contentSeeder: ContentSeeder,
    private val prefsRepo: UserPreferencesRepository,
    private val widgetRefresher: WidgetRefresher? = null,
    private val okHttpClient: OkHttpClient = defaultOkHttpClient(),
    private val baseUrl: String = DEFAULT_BASE_URL,
    private val overlayDir: File = File(context.noBackupFilesDir, "mobile_content"),
    private val json: Json = ContentSeeder.defaultJson
) {
    private val _progress = MutableStateFlow(SyncProgressState())
    val progress: StateFlow<SyncProgressState> = _progress.asStateFlow()

    suspend fun syncNow(remoteBaseUrl: String = baseUrl): SyncResult = withContext(Dispatchers.IO) {
        val cleanBase = remoteBaseUrl.trimEnd('/')
        val manifestUrl = "$cleanBase/site/mobile/manifest.json"
        _progress.value = SyncProgressState(isSyncing = true, message = "Checking for updates…")

        val stagingRoot = File(context.noBackupFilesDir, "mobile_content_staging")
        cleanupOldStaging(stagingRoot)
        val runStaging = File(stagingRoot, UUID.randomUUID().toString())

        try {
            val prefs = prefsRepo.current()
            val installedEntity = contentDb.manifestDao().getInstalled()
            val installedManifest = installedEntity?.manifestJson?.let {
                runCatching { json.decodeFromString<MobileManifestDto>(it) }.getOrNull()
            }

            val reqBuilder = Request.Builder().url(manifestUrl).get()
            if (prefs.lastManifestEtag.isNotBlank()) {
                reqBuilder.header("If-None-Match", prefs.lastManifestEtag)
            }

            val (manifestRaw, newEtag, isNotModified) = okHttpClient.newCall(reqBuilder.build()).execute().use { resp ->
                when (resp.code) {
                    304 -> Triple("", resp.header("ETag") ?: prefs.lastManifestEtag, true)
                    in 200..299 -> {
                        val body = resp.body?.string() ?: throw IOException("Empty manifest body")
                        Triple(body, resp.header("ETag").orEmpty(), false)
                    }
                    404 -> throw IOException("Remote sync feed is not published yet (HTTP 404); using bundled offline library.")
                    else -> throw IOException("Manifest HTTP ${resp.code}")
                }
            }

            val nowMs = System.currentTimeMillis()
            if (isNotModified) {
                prefsRepo.recordSyncStatus(nowMs, "Up to date", newEtag)
                val res = SyncResult.UpToDate
                _progress.value = SyncProgressState(false, "Up to date", res)
                return@withContext res
            }

            val remoteManifest = json.decodeFromString<MobileManifestDto>(manifestRaw)
            if (remoteManifest.schemaVersion > SUPPORTED_SCHEMA_VERSION) {
                val res = SyncResult.AppUpdateRequired(remoteManifest.schemaVersion)
                prefsRepo.recordSyncStatus(nowMs, "App update required (schema v${remoteManifest.schemaVersion})", newEtag)
                _progress.value = SyncProgressState(false, "App update required", res)
                return@withContext res
            }

            if (installedManifest?.contentHash == remoteManifest.contentHash) {
                prefsRepo.recordSyncStatus(nowMs, "Up to date", newEtag)
                val res = SyncResult.UpToDate
                _progress.value = SyncProgressState(false, "Up to date", res)
                return@withContext res
            }

            val oldFiles = installedManifest?.files.orEmpty()
            val changedEntries = remoteManifest.files.entries.filter { (key, meta) ->
                oldFiles[key]?.sha256 != meta.sha256
            }
            if (changedEntries.isEmpty()) {
                contentSeeder.recordInstalledManifest(remoteManifest, manifestRaw, nowMs)
                prefsRepo.recordSyncStatus(nowMs, "Up to date", newEtag)
                val res = SyncResult.UpToDate
                _progress.value = SyncProgressState(false, "Up to date", res)
                return@withContext res
            }

            runStaging.mkdirs()
            val canonicalStaging = runStaging.canonicalFile

            // Download & verify ALL changed files into staging before mutating live data
            changedEntries.forEachIndexed { idx, (key, meta) ->
                _progress.value = SyncProgressState(
                    isSyncing = true,
                    message = "Downloading ${idx + 1}/${changedEntries.size}…"
                )
                val url = if (!meta.sourcePath.isNullOrBlank()) {
                    "$cleanBase/${meta.sourcePath.trimStart('/')}"
                } else {
                    "$cleanBase/site/mobile/${key.trimStart('/')}"
                }
                val bytes = downloadBytes(url)
                if (bytes.size.toLong() != meta.bytes) {
                    throw IOException("Size mismatch for $key: expected ${meta.bytes}, got ${bytes.size}")
                }
                val actualSha = sha256Hex(bytes)
                if (!actualSha.equals(meta.sha256, ignoreCase = true)) {
                    throw IOException("SHA-256 mismatch for $key")
                }
                val targetFile = File(runStaging, key).canonicalFile
                if (!targetFile.path.startsWith(canonicalStaging.path + File.separator)) {
                    throw SecurityException("Unsafe path in manifest: $key")
                }
                targetFile.parentFile?.mkdirs()
                targetFile.writeBytes(bytes)
            }

            // Atomically apply verified files into overlay directory
            _progress.value = SyncProgressState(isSyncing = true, message = "Indexing updates…")
            overlayDir.mkdirs()
            val canonicalOverlay = overlayDir.canonicalFile
            for ((key, _) in changedEntries) {
                val staged = File(runStaging, key)
                val dest = File(overlayDir, key).canonicalFile
                if (!dest.path.startsWith(canonicalOverlay.path + File.separator)) {
                    throw SecurityException("Unsafe overlay destination: $key")
                }
                dest.parentFile?.mkdirs()
                val tmp = File(dest.parentFile, "${dest.name}.tmp")
                staged.copyTo(tmp, overwrite = true)
                if (!tmp.renameTo(dest)) {
                    tmp.copyTo(dest, overwrite = true)
                    tmp.delete()
                }
            }

            // Update ONLY changed JSON tables inside Room transactions
            for ((key, meta) in changedEntries) {
                val file = File(overlayDir, key)
                when (meta.kind) {
                    "catalog" -> contentSeeder.applyCatalogDelta(file.readText(Charsets.UTF_8))
                    "glossary" -> contentSeeder.applyGlossaryDelta(file.readText(Charsets.UTF_8))
                    "flashcards" -> contentSeeder.applyFlashcardsDelta(file.readText(Charsets.UTF_8))
                    "bridges" -> contentSeeder.applyBridgesDelta(file.readText(Charsets.UTF_8))
                    "course" -> contentSeeder.applyCourseDelta(file.readText(Charsets.UTF_8))
                }
            }

            // Remove obsolete files no longer present in manifest
            for (obsoleteKey in oldFiles.keys - remoteManifest.files.keys) {
                val f = File(overlayDir, obsoleteKey)
                if (f.isFile && f.canonicalFile.path.startsWith(canonicalOverlay.path + File.separator)) {
                    f.delete()
                }
            }

            val manifestDest = File(overlayDir, "manifest.json")
            manifestDest.writeText(manifestRaw, Charsets.UTF_8)
            contentSeeder.recordInstalledManifest(remoteManifest, manifestRaw, nowMs)
            prefsRepo.recordSyncStatus(nowMs, "Updated ${changedEntries.size} file(s)", newEtag)
            widgetRefresher?.refreshAll()

            val res = SyncResult.Updated(changedEntries.size, remoteManifest.contentHash)
            _progress.value = SyncProgressState(false, "Updated ${changedEntries.size} file(s)", res)
            res
        } catch (ex: Exception) {
            val msg = ex.message ?: ex.javaClass.simpleName
            runCatching { prefsRepo.recordSyncStatus(System.currentTimeMillis(), "Sync failed: $msg") }
            val res = SyncResult.Failed(msg)
            _progress.value = SyncProgressState(false, "Sync failed: $msg", res)
            res
        } finally {
            runCatching { runStaging.deleteRecursively() }
        }
    }

    private fun downloadBytes(url: String): ByteArray {
        val req = Request.Builder().url(url).get().build()
        okHttpClient.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) throw IOException("HTTP ${resp.code} for $url")
            return resp.body?.bytes() ?: throw IOException("Empty body for $url")
        }
    }

    private fun cleanupOldStaging(stagingRoot: File) {
        runCatching {
            if (stagingRoot.exists()) stagingRoot.deleteRecursively()
        }
    }

    companion object {
        const val DEFAULT_BASE_URL = "https://rcgchandu.github.io/ryan-knowledge-repository"
        const val SUPPORTED_SCHEMA_VERSION = 1

        fun defaultOkHttpClient(): OkHttpClient = OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()

        fun sha256Hex(bytes: ByteArray): String =
            MessageDigest.getInstance("SHA-256").digest(bytes)
                .joinToString("") { "%02x".format(it) }
    }
}
