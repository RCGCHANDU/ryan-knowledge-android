package com.rcgchandu.ryanknowledge.data.content

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        PillarEntity::class,
        CourseEntity::class,
        ChapterEntity::class,
        MicroCardEntity::class,
        RecallCardEntity::class,
        RecallCardChapterLinkEntity::class,
        GlossaryTermEntity::class,
        ConceptBridgeEntity::class,
        LearningPathEntity::class,
        InstalledManifestEntity::class,
        SearchDocEntity::class,
        SearchDocFtsEntity::class
    ],
    version = 1,
    exportSchema = true
)
abstract class ContentDatabase : RoomDatabase() {
    abstract fun catalogDao(): CatalogDao
    abstract fun chapterDao(): ChapterDao
    abstract fun microCardDao(): MicroCardDao
    abstract fun recallCardDao(): RecallCardDao
    abstract fun glossaryDao(): GlossaryDao
    abstract fun bridgeDao(): BridgeDao
    abstract fun searchDao(): SearchDao
    abstract fun manifestDao(): ManifestDao

    companion object {
        const val DB_NAME = "content.db"

        fun create(context: Context): ContentDatabase =
            Room.databaseBuilder(context.applicationContext, ContentDatabase::class.java, DB_NAME)
                .setJournalMode(JournalMode.WRITE_AHEAD_LOGGING)
                .fallbackToDestructiveMigration(dropAllTables = true)
                .build()
    }
}
