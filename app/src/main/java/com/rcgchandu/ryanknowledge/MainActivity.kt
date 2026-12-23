package com.rcgchandu.ryanknowledge

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.rcgchandu.ryanknowledge.data.prefs.AppPreferences
import com.rcgchandu.ryanknowledge.ui.navigation.AppNavHost
import com.rcgchandu.ryanknowledge.ui.theme.RyanKnowledgeTheme

class MainActivity : ComponentActivity() {
    private var pendingLaunchAction by mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        pendingLaunchAction = intent?.getStringExtra(EXTRA_LAUNCH_ACTION)
        val container = (application as RyanKnowledgeApp).container

        setContent {
            val prefs by container.preferencesRepository.preferences.collectAsState(initial = AppPreferences())
            RyanKnowledgeTheme(
                themeMode = prefs.themeMode,
                readingFontScalePct = prefs.readingFontScalePct
            ) {
                AppNavHost(
                    container = container,
                    initialAction = pendingLaunchAction,
                    onActionConsumed = { pendingLaunchAction = null }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        intent.getStringExtra(EXTRA_LAUNCH_ACTION)?.let {
            pendingLaunchAction = it
        }
    }

    companion object {
        const val EXTRA_LAUNCH_ACTION = "EXTRA_LAUNCH_ACTION"
        const val ACTION_START_SESSION = "start_session"
        const val ACTION_START_LISTEN = "start_listen"
    }
}
