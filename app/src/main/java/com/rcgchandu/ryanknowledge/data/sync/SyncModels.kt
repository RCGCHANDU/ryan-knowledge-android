package com.rcgchandu.ryanknowledge.data.sync

sealed interface SyncResult {
    data object UpToDate : SyncResult
    data class Updated(val updatedFilesCount: Int, val newContentHash: String) : SyncResult
    data class AppUpdateRequired(val remoteSchemaVersion: Int) : SyncResult
    data class Failed(val reason: String) : SyncResult
}

data class SyncProgressState(
    val isSyncing: Boolean = false,
    val message: String = "",
    val lastResult: SyncResult? = null
)
