package com.rcgchandu.ryanknowledge.ui.navigation

import android.Manifest
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Today
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.MainActivity
import com.rcgchandu.ryanknowledge.ui.audio.ListenFullPlayerSheet
import com.rcgchandu.ryanknowledge.ui.audio.ListenMiniPlayer
import com.rcgchandu.ryanknowledge.ui.bridges.BridgesViewModel
import com.rcgchandu.ryanknowledge.ui.bridges.ConceptBridgesScreen
import com.rcgchandu.ryanknowledge.ui.labs.LabRunnerScreen
import com.rcgchandu.ryanknowledge.ui.labs.LabsCatalogScreen
import com.rcgchandu.ryanknowledge.ui.labs.LabsViewModel
import com.rcgchandu.ryanknowledge.ui.learn.CourseDetailScreen
import com.rcgchandu.ryanknowledge.ui.learn.LearnScreen
import com.rcgchandu.ryanknowledge.ui.learn.LearnViewModel
import com.rcgchandu.ryanknowledge.ui.learn.PathDetailScreen
import com.rcgchandu.ryanknowledge.ui.reader.ChapterReaderScreen
import com.rcgchandu.ryanknowledge.ui.reader.ChapterReaderViewModel
import com.rcgchandu.ryanknowledge.ui.saved.SavedScreen
import com.rcgchandu.ryanknowledge.ui.saved.SavedViewModel
import com.rcgchandu.ryanknowledge.ui.search.SearchScreen
import com.rcgchandu.ryanknowledge.ui.search.SearchViewModel
import com.rcgchandu.ryanknowledge.ui.session.SessionScreen
import com.rcgchandu.ryanknowledge.ui.session.SessionViewModel
import com.rcgchandu.ryanknowledge.ui.settings.SettingsScreen
import com.rcgchandu.ryanknowledge.ui.settings.SettingsViewModel
import com.rcgchandu.ryanknowledge.ui.theme.LocalIsDarkSurface
import com.rcgchandu.ryanknowledge.ui.theme.LocalIsSepiaTheme
import com.rcgchandu.ryanknowledge.ui.today.TodayScreen
import com.rcgchandu.ryanknowledge.ui.today.TodayViewModel
import com.rcgchandu.ryanknowledge.webview.ThemeCssMapper

@Composable
fun AppNavHost(
    container: AppContainer,
    initialAction: String? = null,
    onActionConsumed: () -> Unit = {}
) {
    val navController = rememberNavController()
    val prefs by container.preferencesRepository.preferences.collectAsState(initial = com.rcgchandu.ryanknowledge.data.prefs.AppPreferences())
    val listenState by container.listenController.state.collectAsState()
    var showFullPlayer by remember { mutableStateOf(false) }

    val notifLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ ->
        container.listenController.startTodayDeck()
    }

    fun startListenWithPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            container.listenController.startTodayDeck()
        }
    }

    LaunchedEffect(initialAction) {
        when (initialAction) {
            MainActivity.ACTION_START_SESSION -> {
                navController.navigate(AppRoutes.Session) { launchSingleTop = true }
                onActionConsumed()
            }
            MainActivity.ACTION_START_LISTEN -> {
                startListenWithPermission()
                onActionConsumed()
            }
        }
    }

    val isDark = LocalIsDarkSurface.current
    val isSepia = LocalIsSepiaTheme.current
    val readerThemeKey = ThemeCssMapper.readerThemeKey(prefs.themeMode, isDark)
    val labThemeKey = ThemeCssMapper.labThemeKey(prefs.themeMode, isDark)
    val isAmoled = isDark && !isSepia

    val backStack by navController.currentBackStackEntryAsState()
    val destRoute = backStack?.destination?.route.orEmpty()
    val showBottomBar = destRoute.endsWith("Today") ||
        destRoute.endsWith("Learn") ||
        destRoute.endsWith("Search") ||
        destRoute.endsWith("Saved")

    if (showFullPlayer) {
        ListenFullPlayerSheet(
            state = listenState,
            onDismiss = { showFullPlayer = false },
            onTogglePlayPause = { container.listenController.togglePlayPause() },
            onPrev = { container.listenController.seekPrevious() },
            onNext = { container.listenController.seekNext() },
            onSpeedSelected = { container.listenController.setSpeed(it) },
            onThinkPauseChanged = { container.listenController.setThinkPauseEnabled(it) }
        )
    }

    Scaffold(
        bottomBar = {
            Column {
                ListenMiniPlayer(
                    state = listenState,
                    onTogglePlayPause = { container.listenController.togglePlayPause() },
                    onNext = { container.listenController.seekNext() },
                    onDismiss = { container.listenController.stopAndDismiss() },
                    onExpand = { showFullPlayer = true }
                )
                if (showBottomBar) {
                    NavigationBar {
                        NavigationBarItem(
                            selected = destRoute.endsWith("Today"),
                            onClick = { navController.navigate(AppRoutes.Today) { popUpTo(AppRoutes.Today) { inclusive = true } } },
                            icon = { Icon(Icons.Rounded.Today, contentDescription = null) },
                            label = { Text("Today") }
                        )
                        NavigationBarItem(
                            selected = destRoute.endsWith("Learn"),
                            onClick = { navController.navigate(AppRoutes.Learn) { launchSingleTop = true } },
                            icon = { Icon(Icons.Rounded.MenuBook, contentDescription = null) },
                            label = { Text("Learn") }
                        )
                        NavigationBarItem(
                            selected = destRoute.endsWith("Search"),
                            onClick = { navController.navigate(AppRoutes.Search) { launchSingleTop = true } },
                            icon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                            label = { Text("Search") }
                        )
                        NavigationBarItem(
                            selected = destRoute.endsWith("Saved"),
                            onClick = { navController.navigate(AppRoutes.Saved) { launchSingleTop = true } },
                            icon = { Icon(Icons.Rounded.Bookmark, contentDescription = null) },
                            label = { Text("Saved") }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = AppRoutes.Today,
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            composable<AppRoutes.Today> {
                val vm: TodayViewModel = viewModel(factory = TodayViewModel.factory(container))
                val state by vm.state.collectAsState()
                LaunchedEffect(Unit) { vm.refresh() }
                TodayScreen(
                    state = state,
                    onStartSession = { navController.navigate(AppRoutes.Session) },
                    onListenToday = { startListenWithPermission() },
                    onOpenBridges = { navController.navigate(AppRoutes.ConceptBridges) },
                    onOpenLabs = { navController.navigate(AppRoutes.LabsCatalog) },
                    onOpenSettings = { navController.navigate(AppRoutes.Settings) },
                    onCompleteOnboarding = { pathId -> vm.completeOnboarding(pathId) },
                    onRetry = { vm.refresh() }
                )
            }

            composable<AppRoutes.Session> {
                val vm: SessionViewModel = viewModel(factory = SessionViewModel.factory(container))
                val state by vm.state.collectAsState()
                SessionScreen(
                    state = state,
                    themeKey = readerThemeKey,
                    fontScalePct = prefs.readingFontScalePct,
                    assetLoader = container.readerAssetLoader,
                    onClose = { navController.popBackStack() },
                    onCompleteMicroCard = { vm.completeCurrentMicroCard() },
                    onRevealRecall = { vm.revealAnswer() },
                    onRateRecall = { vm.rateCurrentRecall(it) },
                    onCompleteBridge = { vm.completeCurrentBridge() },
                    onSkip = { vm.skipOrDismissCurrent() },
                    onKeepGoing = { vm.keepGoing() },
                    onToggleBookmark = { vm.toggleBookmark() },
                    onSaveNote = { vm.saveNote(it) },
                    onOpenChapter = { c, ch, anchor ->
                        navController.navigate(AppRoutes.ChapterReader(c, ch, anchor))
                    },
                    onOpenLab = { slug -> navController.navigate(AppRoutes.LabRunner(slug)) },
                    onListenDeck = { startListenWithPermission() }
                )
            }

            composable<AppRoutes.ChapterReader> { entry ->
                val route = entry.toRoute<AppRoutes.ChapterReader>()
                val vm: ChapterReaderViewModel = viewModel(
                    key = "${route.courseSlug}/${route.chapterSlug}",
                    factory = ChapterReaderViewModel.factory(container, route.courseSlug, route.chapterSlug)
                )
                val state by vm.state.collectAsState()
                ChapterReaderScreen(
                    state = state,
                    initialAnchor = route.anchor,
                    themeKey = readerThemeKey,
                    fontScalePct = prefs.readingFontScalePct,
                    assetLoader = container.readerAssetLoader,
                    onBack = { navController.popBackStack() },
                    onMarkRead = { vm.markChapterRead() },
                    onToggleBookmark = { vm.toggleBookmark() },
                    onSaveNote = { vm.saveNote(it) },
                    onListenChapter = { container.listenController.startChapter(route.courseSlug, route.chapterSlug) },
                    onOpenLab = { slug -> navController.navigate(AppRoutes.LabRunner(slug ?: route.courseSlug)) },
                    onOpenChapter = { c, ch, anchor ->
                        navController.navigate(AppRoutes.ChapterReader(c, ch, anchor))
                    }
                )
            }

            composable<AppRoutes.Learn> {
                val vm: LearnViewModel = viewModel(factory = LearnViewModel.factory(container))
                val state by vm.state.collectAsState()
                LaunchedEffect(Unit) { vm.refresh() }
                LearnScreen(
                    state = state,
                    onOpenPath = { pathId -> navController.navigate(AppRoutes.PathDetail(pathId)) },
                    onOpenCourse = { slug -> navController.navigate(AppRoutes.CourseDetail(slug)) },
                    onToggleTrack = { id, type -> vm.toggleTrack(id, type) }
                )
            }

            composable<AppRoutes.PathDetail> { entry ->
                val route = entry.toRoute<AppRoutes.PathDetail>()
                val vm: LearnViewModel = viewModel(factory = LearnViewModel.factory(container))
                val state by vm.state.collectAsState()
                LaunchedEffect(route.pathId) { vm.loadPath(route.pathId) }
                PathDetailScreen(
                    state = state,
                    onBack = { navController.popBackStack() },
                    onOpenCourse = { slug -> navController.navigate(AppRoutes.CourseDetail(slug)) },
                    onOpenChapter = { c, ch -> navController.navigate(AppRoutes.ChapterReader(c, ch)) },
                    onTogglePin = { pathId -> vm.toggleTrack(pathId, "path") }
                )
            }

            composable<AppRoutes.CourseDetail> { entry ->
                val route = entry.toRoute<AppRoutes.CourseDetail>()
                val vm: LearnViewModel = viewModel(factory = LearnViewModel.factory(container))
                val state by vm.state.collectAsState()
                LaunchedEffect(route.courseSlug) { vm.loadCourse(route.courseSlug) }
                CourseDetailScreen(
                    state = state,
                    onBack = { navController.popBackStack() },
                    onOpenChapter = { c, ch -> navController.navigate(AppRoutes.ChapterReader(c, ch)) },
                    onOpenLab = { slug -> navController.navigate(AppRoutes.LabRunner(slug)) },
                    onTogglePin = { slug -> vm.toggleTrack(slug, "course") }
                )
            }

            composable<AppRoutes.LabsCatalog> {
                val vm: LabsViewModel = viewModel(factory = LabsViewModel.factory(container))
                val state by vm.state.collectAsState()
                LaunchedEffect(Unit) { vm.refresh() }
                LabsCatalogScreen(
                    state = state,
                    onBack = { navController.popBackStack() },
                    onOpenLab = { slug -> navController.navigate(AppRoutes.LabRunner(slug)) }
                )
            }

            composable<AppRoutes.LabRunner> { entry ->
                val route = entry.toRoute<AppRoutes.LabRunner>()
                val vm: LabsViewModel = viewModel(factory = LabsViewModel.factory(container))
                val state by vm.state.collectAsState()
                val title = state.courses.firstOrNull { it.slug == route.courseSlug }?.labTitle ?: route.courseSlug
                LabRunnerScreen(
                    courseSlug = route.courseSlug,
                    labTitle = title,
                    labTheme = labThemeKey,
                    isAmoled = isAmoled,
                    fontScalePct = prefs.readingFontScalePct,
                    assetLoader = container.readerAssetLoader,
                    onBack = { navController.popBackStack() },
                    onOpenChapter = { c, ch, anchor ->
                        navController.navigate(AppRoutes.ChapterReader(c, ch, anchor))
                    },
                    onRecordLabVisit = { sec -> vm.recordLabVisit(route.courseSlug, sec) }
                )
            }

            composable<AppRoutes.Search> {
                val vm: SearchViewModel = viewModel(factory = SearchViewModel.factory(container))
                val state by vm.state.collectAsState()
                SearchScreen(
                    state = state,
                    onQueryChange = { vm.onQueryChange(it) },
                    onFilterChange = { vm.onFilterChange(it) },
                    onOpenChapter = { c, ch -> navController.navigate(AppRoutes.ChapterReader(c, ch)) },
                    onOpenLab = { slug -> navController.navigate(AppRoutes.LabRunner(slug)) }
                )
            }

            composable<AppRoutes.ConceptBridges> {
                val vm: BridgesViewModel = viewModel(factory = BridgesViewModel.factory(container))
                val state by vm.state.collectAsState()
                ConceptBridgesScreen(
                    state = state,
                    onBack = { navController.popBackStack() },
                    onSelectPillar = { vm.selectPillar(it) },
                    onOpenChapter = { c, ch, brId ->
                        brId?.let { vm.markExplored(it) }
                        navController.navigate(AppRoutes.ChapterReader(c, ch))
                    }
                )
            }

            composable<AppRoutes.Saved> {
                val vm: SavedViewModel = viewModel(factory = SavedViewModel.factory(container))
                val state by vm.state.collectAsState()
                LaunchedEffect(Unit) { vm.refresh() }
                SavedScreen(
                    state = state,
                    onDeleteBookmark = { vm.deleteBookmark(it) },
                    onUpdateNote = { n, b -> vm.updateNote(n, b) },
                    onOpenChapter = { c, ch -> navController.navigate(AppRoutes.ChapterReader(c, ch)) }
                )
            }

            composable<AppRoutes.Settings> {
                val vm: SettingsViewModel = viewModel(factory = SettingsViewModel.factory(container))
                val curPrefs by vm.prefs.collectAsState()
                val syncState by vm.syncProgress.collectAsState()
                SettingsScreen(
                    prefs = curPrefs,
                    syncProgress = syncState,
                    onBack = { navController.popBackStack() },
                    onThemeMode = { vm.setThemeMode(it) },
                    onFontScalePct = { vm.setFontScalePct(it) },
                    onDailyNewMicroCards = { vm.setDailyNewMicroCards(it) },
                    onDailyReviewCap = { vm.setDailyReviewCap(it) },
                    onIncludeDailyBridge = { vm.setIncludeDailyBridge(it) },
                    onColdStartDiscovery = { vm.setColdStartDiscovery(it) },
                    onWeeklyRhythmTarget = { vm.setWeeklyRhythmTarget(it) },
                    onThinkPause = { vm.setTtsThinkPauseEnabled(it) },
                    onNudgeEnabled = { vm.setNudgeEnabled(it) },
                    onNudgeTimeMinutes = { vm.setNudgeTimeMinutes(it) },
                    onWifiSyncEnabled = { vm.setWifiSyncEnabled(it) },
                    onSyncNow = { vm.syncNow() }
                )
            }
        }
    }
}
