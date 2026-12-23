package com.rcgchandu.ryanknowledge.ui.audio

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.rcgchandu.ryanknowledge.audio.AndroidTtsEngineAdapter
import com.rcgchandu.ryanknowledge.audio.ListenUiState
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter
import kotlin.math.abs

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ListenFullPlayerSheet(
    state: ListenUiState,
    onDismiss: () -> Unit,
    onTogglePlayPause: () -> Unit,
    onPrev: () -> Unit,
    onNext: () -> Unit,
    onSpeedSelected: (Float) -> Unit,
    onThinkPauseChanged: (Boolean) -> Unit
) {
    val context = LocalContext.current
    val speeds = listOf(0.8f, 1.0f, 1.25f, 1.5f, 1.75f, 2.0f)

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "Listen Mode · ${state.currentIndex + 1} of ${state.totalItems.coerceAtLeast(1)}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(Modifier.height(8.dp))
            Text(
                text = state.activeTitle.ifBlank { "Ready to listen" },
                style = MaterialTheme.typography.headlineSmall,
                textAlign = TextAlign.Center
            )
            if (state.activeSubtitle.isNotBlank()) {
                Spacer(Modifier.height(4.dp))
                Text(
                    text = state.activeSubtitle,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
            }

            Spacer(Modifier.height(20.dp))
            Row(
                horizontalArrangement = Arrangement.spacedBy(20.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                FilledTonalIconButton(
                    onClick = onPrev,
                    modifier = Modifier.size(56.dp)
                ) {
                    Icon(Icons.Rounded.SkipPrevious, contentDescription = "Previous item")
                }
                Button(
                    onClick = onTogglePlayPause,
                    modifier = Modifier.size(68.dp)
                ) {
                    Icon(
                        imageVector = if (state.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                        contentDescription = if (state.isPlaying) "Pause" else "Play",
                        modifier = Modifier.size(32.dp)
                    )
                }
                FilledTonalIconButton(
                    onClick = onNext,
                    modifier = Modifier.size(56.dp)
                ) {
                    Icon(Icons.Rounded.SkipNext, contentDescription = "Next item")
                }
            }

            Spacer(Modifier.height(20.dp))
            Text(
                text = "Playback speed",
                style = MaterialTheme.typography.labelLarge,
                modifier = Modifier.align(Alignment.Start)
            )
            Spacer(Modifier.height(8.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                speeds.forEach { spd ->
                    val selected = abs(state.speed - spd) < 0.05f
                    FilterChip(
                        selected = selected,
                        onClick = { onSpeedSelected(spd) },
                        label = { Text(DisplayTextFormatter.formatPlaybackSpeed(spd)) }
                    )
                }
            }

            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("3-second think pause", style = MaterialTheme.typography.bodyLarge)
                    Text(
                        "Pause after recall questions before speaking the answer",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Switch(
                    checked = state.thinkPauseEnabled,
                    onCheckedChange = onThinkPauseChanged
                )
            }

            if (state.missingTtsVoice || !state.errorMessage.isNullOrBlank()) {
                Spacer(Modifier.height(12.dp))
                Text(
                    text = state.errorMessage ?: "Offline TTS voice not installed on this device.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.error,
                    textAlign = TextAlign.Center
                )
                if (state.missingTtsVoice) {
                    TextButton(onClick = {
                        runCatching { context.startActivity(AndroidTtsEngineAdapter.installVoiceIntent()) }
                    }) {
                        Text("Install TTS voice data")
                    }
                }
            }
        }
    }
}
