package com.rcgchandu.ryanknowledge.ui.session

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.rcgchandu.ryanknowledge.domain.fsrs.RecallRating
import com.rcgchandu.ryanknowledge.ui.theme.ForgotCoral
import com.rcgchandu.ryanknowledge.ui.theme.GraceAmber
import com.rcgchandu.ryanknowledge.ui.theme.LocalReadingFontScale
import com.rcgchandu.ryanknowledge.ui.theme.SuccessGreen

@Composable
fun RecallFlipCard(
    front: String,
    back: String,
    hint: String,
    kindLabel: String,
    revealed: Boolean,
    intervalPreviews: Map<RecallRating, String>,
    onReveal: () -> Unit,
    onRate: (RecallRating) -> Unit,
    modifier: Modifier = Modifier
) {
    val fontScale = LocalReadingFontScale.current
    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(enabled = !revealed, onClick = onReveal),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            shape = RoundedCornerShape(20.dp)
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Text(
                    text = "$kindLabel · $hint",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.primary
                )
                Spacer(Modifier.height(12.dp))
                Text(
                    text = front,
                    fontSize = (18 * fontScale).sp,
                    lineHeight = (26 * fontScale).sp,
                    fontWeight = FontWeight.Medium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                if (revealed) {
                    Spacer(Modifier.height(16.dp))
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                    Spacer(Modifier.height(16.dp))
                    Text(
                        text = back,
                        fontSize = (16 * fontScale).sp,
                        lineHeight = (24 * fontScale).sp,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                } else {
                    Spacer(Modifier.height(24.dp))
                    Text(
                        text = "Tap card or button below to reveal answer",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        if (!revealed) {
            Button(
                onClick = onReveal,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 52.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text("Show Answer")
            }
        } else {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                RatingButton(
                    label = "Forgot",
                    subLabel = intervalPreviews[RecallRating.FORGOT] ?: "soon",
                    containerColor = ForgotCoral,
                    onClick = { onRate(RecallRating.FORGOT) },
                    modifier = Modifier.weight(1f)
                )
                RatingButton(
                    label = "Fuzzy",
                    subLabel = intervalPreviews[RecallRating.FUZZY] ?: "1d",
                    containerColor = GraceAmber,
                    onClick = { onRate(RecallRating.FUZZY) },
                    modifier = Modifier.weight(1f)
                )
                RatingButton(
                    label = "Got it",
                    subLabel = intervalPreviews[RecallRating.GOT_IT] ?: "3d",
                    containerColor = SuccessGreen,
                    onClick = { onRate(RecallRating.GOT_IT) },
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}

@Composable
private fun RatingButton(
    label: String,
    subLabel: String,
    containerColor: androidx.compose.ui.graphics.Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    OutlinedButton(
        onClick = onClick,
        modifier = modifier.heightIn(min = 56.dp),
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.outlinedButtonColors(
            containerColor = containerColor.copy(alpha = 0.12f),
            contentColor = containerColor
        )
    ) {
        Column(horizontalAlignment = androidx.compose.ui.Alignment.CenterHorizontally) {
            Text(label, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelLarge)
            Text(subLabel, style = MaterialTheme.typography.labelSmall)
        }
    }
}
