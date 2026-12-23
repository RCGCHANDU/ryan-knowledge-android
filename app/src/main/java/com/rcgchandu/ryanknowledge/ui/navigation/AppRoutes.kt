package com.rcgchandu.ryanknowledge.ui.navigation

import kotlinx.serialization.Serializable

object AppRoutes {
    @Serializable
    data object Today

    @Serializable
    data object Learn

    @Serializable
    data class CourseDetail(val courseSlug: String)

    @Serializable
    data class PathDetail(val pathId: String)

    @Serializable
    data object Search

    @Serializable
    data object Saved

    @Serializable
    data object Session

    @Serializable
    data class ChapterReader(
        val courseSlug: String,
        val chapterSlug: String,
        val anchor: String? = null
    )

    @Serializable
    data object LabsCatalog

    @Serializable
    data class LabRunner(val courseSlug: String)

    @Serializable
    data object ConceptBridges

    @Serializable
    data object Settings
}
