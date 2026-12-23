package com.rcgchandu.ryanknowledge.data.content

import android.content.Context
import androidx.room.withTransaction
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File

class ContentSeeder(
    private val context: Context,
    private val contentDb: ContentDatabase,
    private val overlayDir: File = File(context.noBackupFilesDir, "mobile_content"),
    private val json: Json = defaultJson
) {
    private val seedMutex = Mutex()

    suspend fun ensureSeeded(): Boolean = ensureSeeded(force = false)

    suspend fun ensureSeeded(force: Boolean): Boolean = withContext(Dispatchers.IO) {
        seedMutex.withLock {
            val manifestRaw = readTextPreferringOverlay("manifest.json")
                ?: throw IllegalStateException("Bundled site/mobile/manifest.json not found in assets.")
            val manifest = json.decodeFromString<MobileManifestDto>(manifestRaw)
            val installed = contentDb.manifestDao().getInstalled()
            val hasChapters = contentDb.chapterDao().countChapters() > 0
            if (!force && installed?.contentHash == manifest.contentHash && hasChapters) {
                return@withLock false
            }

            val catalogRaw = readRequiredText("catalog.json")
            val glossaryRaw = readRequiredText("glossary.json")
            val flashcardsRaw = readRequiredText("flashcards.json")
            val bridgesRaw = readRequiredText("bridges.json")

            val catalog = json.decodeFromString<MobileCatalogDto>(catalogRaw)
            val glossary = json.decodeFromString<List<GlossaryTermDto>>(glossaryRaw)
            val flashcards = json.decodeFromString<List<FlashcardDto>>(flashcardsRaw)
            val bridges = json.decodeFromString<BridgesEnvelopeDto>(bridgesRaw).bridges

            val courseBundles = catalog.courses.map { courseMeta ->
                val raw = readRequiredText("courses/${courseMeta.slug}.json")
                json.decodeFromString<CourseBundleDto>(raw)
            }

            contentDb.withTransaction {
                contentDb.searchDao().clearDocs()
                contentDb.recallCardDao().clearLinks()
                contentDb.recallCardDao().clearCards()
                contentDb.microCardDao().clearCards()
                contentDb.chapterDao().clearChapters()
                contentDb.glossaryDao().clearTerms()
                contentDb.bridgeDao().clearBridges()
                contentDb.catalogDao().clearLearningPaths()
                contentDb.catalogDao().clearCourses()
                contentDb.catalogDao().clearPillars()

                ingestCatalogInternal(catalog)
                ingestGlossaryInternal(glossary)
                ingestFlashcardsInternal(flashcards)
                ingestBridgesInternal(bridges)

                courseBundles.forEach { bundle ->
                    ingestCourseBundleInternal(bundle, clearExisting = false)
                }

                // Lab search docs
                val labDocs = catalog.courses.map { c ->
                    SearchDocEntity(
                        entityType = "lab",
                        entityId = c.slug,
                        courseSlug = c.slug,
                        chapterSlug = null,
                        pillarId = c.pillar,
                        title = c.labTitle.ifBlank { "${c.shortTitle} Interactive Lab" },
                        subtitle = c.shortTitle,
                        bodyText = "${c.labDescription} ${c.tagline} ${c.title}"
                    )
                }
                contentDb.searchDao().insertDocs(labDocs)

                contentDb.manifestDao().upsertInstalled(
                    InstalledManifestEntity(
                        id = 1,
                        schemaVersion = manifest.schemaVersion,
                        repoVersion = manifest.repoVersion,
                        contentHash = manifest.contentHash,
                        manifestJson = manifestRaw,
                        installedAtUtcMs = System.currentTimeMillis()
                    )
                )
            }
            true
        }
    }

    suspend fun applyCatalogDelta(catalogRaw: String) = withContext(Dispatchers.IO) {
        val catalog = json.decodeFromString<MobileCatalogDto>(catalogRaw)
        contentDb.withTransaction {
            contentDb.catalogDao().clearLearningPaths()
            contentDb.catalogDao().clearCourses()
            contentDb.catalogDao().clearPillars()
            contentDb.searchDao().deleteByType("lab")
            ingestCatalogInternal(catalog)
            val labDocs = catalog.courses.map { c ->
                SearchDocEntity(
                    entityType = "lab",
                    entityId = c.slug,
                    courseSlug = c.slug,
                    chapterSlug = null,
                    pillarId = c.pillar,
                    title = c.labTitle.ifBlank { "${c.shortTitle} Interactive Lab" },
                    subtitle = c.shortTitle,
                    bodyText = "${c.labDescription} ${c.tagline} ${c.title}"
                )
            }
            contentDb.searchDao().insertDocs(labDocs)
        }
    }

    suspend fun applyGlossaryDelta(glossaryRaw: String) = withContext(Dispatchers.IO) {
        val glossary = json.decodeFromString<List<GlossaryTermDto>>(glossaryRaw)
        contentDb.withTransaction {
            contentDb.glossaryDao().clearTerms()
            contentDb.searchDao().deleteByType("glossary")
            ingestGlossaryInternal(glossary)
        }
    }

    suspend fun applyFlashcardsDelta(flashcardsRaw: String) = withContext(Dispatchers.IO) {
        val flashcards = json.decodeFromString<List<FlashcardDto>>(flashcardsRaw)
        contentDb.withTransaction {
            contentDb.recallCardDao().clearLinks()
            contentDb.recallCardDao().clearCards()
            ingestFlashcardsInternal(flashcards)
        }
    }

    suspend fun applyBridgesDelta(bridgesRaw: String) = withContext(Dispatchers.IO) {
        val bridges = json.decodeFromString<BridgesEnvelopeDto>(bridgesRaw).bridges
        contentDb.withTransaction {
            contentDb.bridgeDao().clearBridges()
            ingestBridgesInternal(bridges)
        }
    }

    suspend fun applyCourseDelta(courseRaw: String) = withContext(Dispatchers.IO) {
        val bundle = json.decodeFromString<CourseBundleDto>(courseRaw)
        contentDb.withTransaction {
            ingestCourseBundleInternal(bundle, clearExisting = true)
        }
    }

    suspend fun recordInstalledManifest(manifest: MobileManifestDto, manifestRaw: String, nowUtcMs: Long = System.currentTimeMillis()) {
        contentDb.manifestDao().upsertInstalled(
            InstalledManifestEntity(
                id = 1,
                schemaVersion = manifest.schemaVersion,
                repoVersion = manifest.repoVersion,
                contentHash = manifest.contentHash,
                manifestJson = manifestRaw,
                installedAtUtcMs = nowUtcMs
            )
        )
    }

    private suspend fun ingestCatalogInternal(catalog: MobileCatalogDto) {
        val pillarEntities = catalog.pillars.mapIndexed { idx, p ->
            PillarEntity(
                id = p.id,
                title = p.title,
                shortTitle = p.shortTitle,
                description = p.description,
                accentHex = p.accent,
                accentDarkHex = p.accentDark,
                icon = p.icon,
                coursesJson = json.encodeToString(p.courses),
                sortOrder = idx
            )
        }
        val courseEntities = catalog.courses.mapIndexed { idx, c ->
            CourseEntity(
                slug = c.slug,
                pillarId = c.pillar,
                title = c.title,
                shortTitle = c.shortTitle,
                tagline = c.tagline,
                labTitle = c.labTitle,
                labDescription = c.labDescription,
                labType = c.labType,
                labUrl = c.labUrl,
                prerequisitesJson = json.encodeToString(c.prerequisites),
                wordCount = c.wordCount,
                readMinutes = c.readMinutes,
                chapterCount = c.chapterCount,
                cardCount = c.cardCount,
                sortOrder = idx
            )
        }
        val pathEntities = catalog.learningPaths.mapIndexed { idx, lp ->
            LearningPathEntity(
                id = lp.id,
                title = lp.title,
                subtitle = lp.subtitle,
                description = lp.description,
                milestonesJson = json.encodeToString(lp.milestones),
                sortOrder = idx
            )
        }
        contentDb.catalogDao().upsertPillars(pillarEntities)
        contentDb.catalogDao().upsertCourses(courseEntities)
        contentDb.catalogDao().upsertLearningPaths(pathEntities)
    }

    private suspend fun ingestGlossaryInternal(glossary: List<GlossaryTermDto>) {
        val termEntities = glossary.map { g ->
            GlossaryTermEntity(
                id = g.id,
                term = g.term,
                normKey = g.normKey,
                isBridge = g.isBridge,
                coursesJson = json.encodeToString(g.courses),
                pillarsJson = json.encodeToString(g.pillars),
                entriesJson = json.encodeToString(g.entries)
            )
        }
        val searchDocs = glossary.map { g ->
            val firstEntry = g.entries.firstOrNull()
            val body = g.entries.joinToString(" ") { "${it.courseTitle}: ${it.definition}" }
            SearchDocEntity(
                entityType = "glossary",
                entityId = g.id,
                courseSlug = firstEntry?.courseSlug ?: "",
                chapterSlug = firstEntry?.introducedChapterSlug,
                pillarId = g.pillars.firstOrNull() ?: "",
                title = g.term,
                subtitle = if (g.isBridge) "Cross-domain glossary bridge" else (firstEntry?.courseTitle ?: "Glossary"),
                bodyText = body
            )
        }
        contentDb.glossaryDao().upsertTerms(termEntities)
        contentDb.searchDao().insertDocs(searchDocs)
    }

    private suspend fun ingestFlashcardsInternal(flashcards: List<FlashcardDto>) {
        val cardEntities = ArrayList<RecallCardEntity>(flashcards.size)
        val linkEntities = ArrayList<RecallCardChapterLinkEntity>(flashcards.size)
        for (f in flashcards) {
            cardEntities.add(
                RecallCardEntity(
                    id = f.id,
                    kind = f.kind,
                    front = f.front,
                    back = f.back,
                    frontTts = f.frontTts.ifBlank { f.front },
                    backTts = f.backTts.ifBlank { f.back },
                    pillarId = f.pillar,
                    coursesJson = json.encodeToString(f.courses),
                    linkedChaptersJson = json.encodeToString(f.linkedChapters),
                    microCardId = f.microCardId,
                    unlockScope = f.unlockScope,
                    isBridge = f.isBridge,
                    hint = f.hint
                )
            )
            val seenKeys = HashSet<String>()
            for (lc in f.linkedChapters) {
                val ck = "${lc.courseSlug}/${lc.chapterSlug}"
                if (seenKeys.add(ck)) {
                    linkEntities.add(
                        RecallCardChapterLinkEntity(
                            cardId = f.id,
                            chapterKey = ck,
                            courseSlug = lc.courseSlug,
                            chapterSlug = lc.chapterSlug
                        )
                    )
                }
            }
        }
        cardEntities.chunked(500).forEach { contentDb.recallCardDao().upsertCards(it) }
        linkEntities.chunked(500).forEach { contentDb.recallCardDao().upsertLinks(it) }
    }

    private suspend fun ingestBridgesInternal(bridges: List<ConceptBridgeDto>) {
        val entities = bridges.map { b ->
            val pillars = b.links.map { it.pillar }.filter { it.isNotBlank() }.distinct()
            ConceptBridgeEntity(
                id = b.id,
                title = b.title,
                summary = b.summary,
                coursesJson = json.encodeToString(b.courses),
                pillarsJson = json.encodeToString(pillars),
                linksJson = json.encodeToString(b.links)
            )
        }
        contentDb.bridgeDao().upsertBridges(entities)
    }

    private suspend fun ingestCourseBundleInternal(bundle: CourseBundleDto, clearExisting: Boolean) {
        if (clearExisting) {
            contentDb.searchDao().deleteCourseDocs(bundle.slug)
            contentDb.microCardDao().deleteCardsForCourse(bundle.slug)
            contentDb.chapterDao().deleteChaptersForCourse(bundle.slug)
        }

        val chapterEntities = ArrayList<ChapterEntity>(bundle.chapters.size)
        val microCardEntities = ArrayList<MicroCardEntity>()
        val searchDocs = ArrayList<SearchDocEntity>()

        for (ch in bundle.chapters) {
            val chKey = "${bundle.slug}/${ch.slug}"
            chapterEntities.add(
                ChapterEntity(
                    chapterKey = chKey,
                    courseSlug = bundle.slug,
                    chapterSlug = ch.slug,
                    indexInCourse = ch.index,
                    section = ch.section,
                    title = ch.title,
                    summary = ch.summary,
                    chapterKind = ch.chapterKind,
                    wordCount = ch.wordCount,
                    readMinutes = ch.readMinutes,
                    cardCount = ch.cards.size,
                    hasMath = ch.cards.any { it.hasMath },
                    hasMermaid = ch.cards.any { it.hasMermaid },
                    tocJson = json.encodeToString(ch.toc),
                    relatedChaptersJson = json.encodeToString(ch.relatedChapters)
                )
            )
            searchDocs.add(
                SearchDocEntity(
                    entityType = "chapter",
                    entityId = chKey,
                    courseSlug = bundle.slug,
                    chapterSlug = ch.slug,
                    pillarId = bundle.pillar,
                    title = ch.title,
                    subtitle = bundle.shortTitle.ifBlank { bundle.title },
                    bodyText = "${ch.section} ${ch.summary}"
                )
            )
            for (card in ch.cards) {
                microCardEntities.add(
                    MicroCardEntity(
                        id = card.id,
                        courseSlug = bundle.slug,
                        chapterSlug = ch.slug,
                        orderInChapter = card.order,
                        title = card.title,
                        headingId = card.headingId,
                        cardKind = card.cardKind,
                        wordCount = card.wordCount,
                        estSeconds = card.estSeconds,
                        hasMath = card.hasMath,
                        hasMermaid = card.hasMermaid,
                        html = card.html,
                        plainText = card.plainText,
                        ttsText = card.ttsText
                    )
                )
                searchDocs.add(
                    SearchDocEntity(
                        entityType = "micro_card",
                        entityId = card.id,
                        courseSlug = bundle.slug,
                        chapterSlug = ch.slug,
                        pillarId = bundle.pillar,
                        title = card.title,
                        subtitle = "${bundle.shortTitle.ifBlank { bundle.title }} · ${ch.title}",
                        bodyText = card.plainText.take(4000)
                    )
                )
            }
        }

        contentDb.chapterDao().upsertChapters(chapterEntities)
        microCardEntities.chunked(200).forEach { contentDb.microCardDao().upsertCards(it) }
        searchDocs.chunked(300).forEach { contentDb.searchDao().insertDocs(it) }
    }

    private fun readRequiredText(relPath: String): String =
        readTextPreferringOverlay(relPath)
            ?: throw IllegalStateException("Required mobile bundle missing: $relPath")

    private fun readTextPreferringOverlay(relPath: String): String? {
        val normalized = relPath.trimStart('/')
        val overlayFile = File(overlayDir, normalized)
        val canonicalOverlay = overlayDir.canonicalFile
        if (overlayFile.isFile && overlayFile.canonicalFile.path.startsWith(canonicalOverlay.path + File.separator)) {
            return overlayFile.readText(Charsets.UTF_8)
        }
        return try {
            context.assets.open("site/mobile/$normalized").bufferedReader(Charsets.UTF_8).use { it.readText() }
        } catch (_: Exception) {
            null
        }
    }

    companion object {
        val defaultJson: Json = Json {
            ignoreUnknownKeys = true
            isLenient = false
        }
    }
}
