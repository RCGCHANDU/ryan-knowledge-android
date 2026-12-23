package com.rcgchandu.ryanknowledge.data.progress

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

/**
 * Small (< 1 MB) personal user progress database included in Android Auto Backup.
 * Uses JournalMode.TRUNCATE so there are no -wal/-shm sidecar files during backup/restore.
 * NEVER enable destructive migrations on this database!
 */
@Database(
    entities = [
        FsrsCardStateEntity::class,
        ReviewLogEntity::class,
        MicroCardProgressEntity::class,
        ChapterProgressEntity::class,
        LabProgressEntity::class,
        ActiveTrackEntity::class,
        BookmarkEntity::class,
        UserNoteEntity::class,
        DailyActivityEntity::class,
        BridgeExplorationEntity::class
    ],
    version = 1,
    exportSchema = true
)
abstract class UserProgressDatabase : RoomDatabase() {
    abstract fun fsrsDao(): FsrsDao
    abstract fun progressDao(): ProgressDao
    abstract fun labProgressDao(): LabProgressDao
    abstract fun activeTrackDao(): ActiveTrackDao
    abstract fun bookmarkDao(): BookmarkDao
    abstract fun noteDao(): NoteDao
    abstract fun dailyActivityDao(): DailyActivityDao
    abstract fun bridgeExplorationDao(): BridgeExplorationDao

    companion object {
        const val DB_NAME = "user_progress.db"

        fun create(context: Context): UserProgressDatabase =
            Room.databaseBuilder(context.applicationContext, UserProgressDatabase::class.java, DB_NAME)
                .setJournalMode(JournalMode.TRUNCATE)
                .addCallback(object : Callback() {
                    override fun onOpen(db: androidx.sqlite.db.SupportSQLiteDatabase) {
                        super.onOpen(db)
                        db.query("PRAGMA journal_mode=TRUNCATE").use { cursor ->
                            cursor.moveToFirst()
                        }
                    }
                })
                .build()
    }
}
