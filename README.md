# Ryan Knowledge — Native Android Companion App

Offline-first native Android app (Kotlin + Jetpack Compose, Material 3) for learning [**RCGCHANDU/ryan-knowledge-repository**](https://github.com/RCGCHANDU/ryan-knowledge-repository) consistently with minimal daily effort.

## Highlights
- **Tiny Daily Habit Floor (2–3 min/day):** 1-tap **Start Today's Session** serves 1–2 sequential micro-cards from 1–2 pinned learning paths/courses + up to **5 due FSRS-5.0 recall cards** (hard configurable cap) + 1 optional cross-pillar **Concept Bridge** + optional post-chapter **Try the Lab** bonus card, with **Keep going (+3 cards)**.
- **FSRS-5.0 Spaced Recall:** 19 verified default weights (`ts-fsrs@v4.7.1`), 3-button low-friction ratings (**Forgot / Fuzzy / Got it**), single-pass graduation on `New`, same-session re-queue on `Forgot`, and **Progressive Unlock** (cards unlock only after you read their chapter/micro-card, plus optional *Cold-start Discovery* toggle).
- **100% Offline Knowledge Library + Wi-Fi Delta Sync:** Bundles all **6 pillars, 25 courses, 335 chapters, 4,962 micro-cards, 4,112 flashcards, 2,310 glossary terms, 43 concept bridges, KaTeX + Mermaid v10**, and all **25 interactive HTML labs** directly inside the APK. Daily Wi-Fi (`UNMETERED`) checks + manual **Sync Now** fetch only changed SHA-256 files from GitHub Pages (`site/mobile/manifest.json`).
- **Rich Rendering & Synchronized Themes:** Offline `WebViewAssetLoader` + custom `OverlayPathHandler`, persistent reusable reader shell, **Light / Warm Sepia / AMOLED Dark (`#000000`)** + 85–140% font scaling synced across Compose UI, micro-cards, full chapters, KaTeX, Mermaid, and all 25 interactive labs.
- **Background Media3 TTS "Listen" Mode:** Lock-screen & Bluetooth/earbud controls, `0.8x–2.0x` speed, smart LaTeX/code/Mermaid-to-spoken-prose normalizer, and a cancellable **3-second think pause** between recall questions and answers.
- **Habit Touchpoints:** Jetpack Glance `4×2` home-screen widget (144×144 Canvas ring + 1-tap Start/Listen), smart skip-if-done daily nudge (`20:00` default, zero `SCHEDULE_EXACT_ALARM`), and forgiving weekly rhythm (`5/7` default with Grace Days).
- **Android-Only Auto Backup (<1 MB):** Dual-DB architecture keeps `user_progress.db` (`JournalMode.TRUNCATE`) + DataStore preferences inside Android Auto Backup (`backup_rules.xml` & `data_extraction_rules.xml`), while `content.db` + Room FTS4 index + delta cache are excluded and re-seeded cleanly from APK assets on restore.

## Local Development

```bash
# 1. Refresh offline bundled assets from a sibling ryan-knowledge-repository checkout
python3 scripts/sync_bundled_assets.py --source ../ryan-knowledge-repository

# 2. Run JVM + Robolectric (API 35) unit tests, Android Lint, Debug & Release APKs
./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease
```

## Consistent Personal APK Signing (Preserves Room Progress on Upgrades)

Never commit a private keystore (`.p12`, `.jks`, `.keystore`) to Git. To have GitHub Actions produce consistently signed release APKs that upgrade in place over previous installs:

1. **Generate a personal PKCS12 keystore once locally:**
   ```bash
   keytool -genkeypair -v \
     -keystore ryan-knowledge-release.p12 \
     -storetype PKCS12 \
     -keyalg RSA -keysize 2048 \
     -validity 10000 \
     -alias ryan_knowledge
   ```
2. **Base64-encode it:**
   ```bash
   base64 -w0 ryan-knowledge-release.p12
   ```
3. **Add these 4 GitHub Repository Secrets** (*Settings → Secrets and variables → Actions*):
   - `SIGNING_KEYSTORE_BASE64` — base64 output from step 2
   - `SIGNING_STORE_PASSWORD` — keystore password
   - `SIGNING_KEY_ALIAS` — `ryan_knowledge`
   - `SIGNING_KEY_PASSWORD` — key password

Without those secrets, CI still runs tests, Lint, and uploads a debug APK artifact on every push to `main`.

## On-Device Smoke Checklist
1. Open with **Airplane Mode ON** — verify onboarding, Today's Session micro-card math/Mermaid rendering, FTS4 search, and an interactive lab.
2. Switch between **Light / Warm Sepia / AMOLED Dark** and font slider — confirm Compose UI, reader cards, and open lab update together.
3. Tap **Listen** — verify lock-screen media controls, speed switching, Bluetooth/earbud play/pause, and 3-second think pause on recall cards.
4. Add the **Ryan Knowledge** Glance widget to your home screen — confirm 1-tap **Start** and **Listen** launch cleanly and the progress ring updates after finishing a card.
5. Verify Android Auto Backup allowlist on device:
   ```bash
   adb shell bmgr backupnow com.rcgchandu.ryanknowledge
   ```
