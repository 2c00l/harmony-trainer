# Harmony Trainer: progress

## PitchSense 1.0.8 on iOS and Android (2026-11-30)

- Speaker echo cancellation starts on for new installs and upgrades from the previous off-by-default releases. The automatic route bypasses it for headphones. Switching it off in 1.0.8 persists across launches.
- Transpose updates its buttons in place. Repeated taps on either arrow and the original-key button keep the bottom bar and song position steady.
- Google Play accepted Android version code 10 on the production track. A fresh read confirmed both English release notes and the signed bundle hash. The Android release source is `55d9cd1`.
- Apple accepted iOS build 10 and reports `WAITING_FOR_REVIEW`, with automatic release after approval. The iOS release source is `e6324c4`. Each platform update is based on its previous store build.
- The Android emulator confirmed the upgraded microphone setting, speaker and headphone capture constraints, and repeated taps on the scrolled controls. macOS WebKit passed the microphone, transpose, recording and playback checks. The signed packages matched their release sources. iOS build run 46497225448 and WebKit run 46497230242 succeeded.

## PitchSense 1.0.7 on Google Play (2026-11-29)

- Saved songs select playback buffering when opened. Live tuning and new melody recording select low latency. The selection is the same on every Android model. The cursor follows the audio clock on each drawn frame.
- Fixed short practice recordings, the end of recordings, and exported track levels.
- Google Play accepted version code 9 for production in edit 01813969281239008057. A fresh production read at 22:34 UTC confirmed the version, both English release notes and the signed bundle SHA-256 bc0e869ef4e598254ccb42b629c21e49190535379588f227eae29c87e88f822d. The UK public listing still showed the previous release notes immediately after submission.
- All 41 unit tests, 10 practice checks and 13 browser regression checks passed. Android playback instrumentation passed locally and in Firebase Test Lab. All 51 web assets in the signed Android bundle matched the release source.

## 1.0.6 playback volume presets (2026-11-28)

- Imported vocals, recorded melodies and backing default to 150%. Saved takes default to 200%. Settings and per-song Volume controls remain adjustable. Stored values that match an old factory preset migrate to the new maximum.
- Google Play accepted Android version code 8 for production. A fresh Play API read confirmed the signed bundle hash and both release notes. The committed edit was 09863897551052060796.
- Apple received iOS build 9 and reports WAITING_FOR_REVIEW with automatic release after approval. GitHub Actions run 46196995896 built and submitted it.
- All 36 unit and DSP tests, 11 browser regression checks and 8 practice checks passed. Comparing the Android and iOS packages with their respective 1.0.4 releases showed identical audio engine files. The four changed web assets implement the volume presets, their migration and the Settings version label.
- The owner reports repeated speaker stutter on the Galaxy A13 and smooth playback on the XCover 3 and Galaxy J7 Prime. The A13 cause is still unconfirmed. Its test build is separate from this release.

## Previous release: 1.0.4 mixes and practice (2026-11-28)

- Imported vocal defaults to 35%, own melody 100%, backing 50%, saved take 125%. Each song saves its own Volume mix; Settings controls defaults.
- Practice saves A/B bounds and 50/75/90/100% speed per song, preserving pitch. Playback repeats; recording captures one pass. Takes remember their speed and align for normal-speed playback/export. Existing short-take minimum still applies.
- Passed 34 unit/DSP tests, 11 regression checks, 8 Chrome practice checks and 5 macOS WebKit checks. Android 14/WebView 113 emulator verified raw mic/media keys and 75% section repetition at unchanged pitch. Physical Samsung/iPhone tests remain unperformed.
- Android 1.0.4 versionCode 6 submitted to Google Play production: committed edit 04258997397391909758. APK: C:/Users/c_sen/Downloads/PitchSense-1.0.4.apk. Signature preserved and uploaded bundle hash verified.
- iOS 1.0.4 build 8 VALID and WAITING_FOR_REVIEW, AFTER_APPROVAL. Superseded pending 1.0.3, preserving all 32 screenshots/metadata. Version ID 5ac252f3-8648-4add-8a7a-74ee281fd584; build c22fdbc9-add2-459d-afc9-6255f8601c17. Source cfb5d09; release CI 46138133770; WebKit CI 46138136226. APK/IPA source matches verified.
- Receipts: artifacts/pitchsense-1.0.4-{play-submission,apple-submission,builds,release-receipt}.json. Both submissions complete; approval/public availability pending. Laptop can be shut down; no local process is needed.

## Previous release: 1.0.3 performance and audio fix (2026-11-28)

- Owner reported severe stuttering on Galaxy A13, original vocals too loud, and XCover volume buttons controlling call audio; requested a broad bug hunt and both store updates. Then requested faster separation only if quality is retained.
- Reproduced 1.0.2 long-song slowdown under Chrome 6x CPU throttling: about 8 FPS / 3.2 s pitch lag near 4:30. New bounded live-pitch worker, indexed visible timeline and reduced drawing work give 42�55 FPS / 67�77 ms p95 pitch lag in equivalent local runs. These are desktop stress tests, not measured Samsung performance. Extreme 12x stress still drops frames; stale pitch work no longer queues for seconds.
- Default vocal 35%, music 50%, saved take 125%, with persistent Volume sliders while playing. Existing untouched defaults migrate; other custom levels remain. Disable microphone echo processing by default and reassert Android STREAM_MUSIC on resume. Android 14 / WebView 113 emulator confirms raw 48 kHz capture, running worklet/worker and physical-key events on STREAM_MUSIC with MODE_NORMAL. Physical A13/XCover/iPhone were not connected; OEM routing cannot be certified here.
- Fixed stale microphone/transpose starts after cancellation, recording save races and failure rollback, preserved recording sample rates across output changes (including loops), and bounded audio/video encoder queues. Audio imports process model-sized chunks with shared overlap-add instead of retaining full-song stereo spectra (about 16 MB spectral scratch rather than roughly 1 GB at six minutes).
- Vocal isolation keeps the same bundled Spleeter fp16 model and settings. Three-chunk comparison has exactly equal model input tensors and output differences at floating-point roundoff (145 dB SNR; maximum sample difference 7.45e-9). Timing difference on this host is within noise (~0.6%); do not promise a separation speedup. Tail reconstruction and stereo/chunk-boundary tests pass; synthetic melody accuracy remains 100%.
- Checks: 30 unit/DSP tests (real bundled model included), playback/recording/import/transposition/audio+video export flows, small-screen/tablet layouts, and 11 focused regression checks. Raw evidence under artifacts/performance, regression, separation, android. macOS WebKit also passes live pitch, recording, playback, mix controls and 390px layout with no exceptions. Test-harness issues (restricted port 4190 and injected microphone module origin) were resolved; no app changes were needed for them. Final compatibility run: `46135390342` (success).
- Android release 1.0.3 versionCode 5 built with the existing signing certificate. APK: `~/Downloads/PitchSense-1.0.3.apk`. iOS 1.0.3 build 7: CI `46134449265` succeeded, all 30 tests passed without skips, Apple processing VALID. Both packaged apps were checked against the fixed source files.
- **Submitted both stores on 2026-11-28 at approximately 10:31 UTC.** Google Play production edit `07451814472057554671` committed normally (automatic review); fresh edit read-back verified vc5 and both PitchSense listings, then diagnostic edit was deleted. Do not reuse the committed edit. Apple superseded the pending 1.0.2 review with 1.0.3 build 7 and is **WAITING_FOR_REVIEW**, automatic release after approval. Version ID remains `5ac252f3-8648-4add-8a7a-74ee281fd584`; build ID `284b8120-2eaa-4d82-8dd2-5cd69966a3fe`. Names/privacy links and all 32 screenshots were preserved and verified; website/privacy/deletion pages remain live.
- Receipts: `artifacts/pitchsense-1.0.3-release-receipt.json`, `artifacts/pitchsense-1.0.3-apple-submission.json`, `artifacts/pitchsense-1.0.3-play-submission.json`. Store approval/public availability is pending; no owner action is needed for submission.

## Previous release: PitchSense: Sing in Tune (2026-11-27)

- Owner requested the public rename from Pitchline to **PitchSense: Sing in Tune**. Keep `com.studymusictheory.pitchline`, signing keys, and existing database/settings keys so this updates the existing app and preserves user data.
- Version 1.0.2: Android versionCode 4; iOS build 6. Android signed APK: `~/Downloads/PitchSense-1.0.2.apk`. The certificate matches the 1.0.1 APK. iOS CI run `46049611774` succeeded and uploaded; exported IPA metadata was checked for the exact new name and version.
- Updated native labels, app copy, microphone prompts, Settings footer, video-export watermark, store descriptions/review notes, both website URL trees, and screenshot source/compositions. Tests 22/22; targeted mobile/tablet QA clean.
- All store screenshots regenerated. New promo: `~/Projects/app-previews/out/pitchsense-iphone.mp4`; Play cut `out/play/pitchsense.mp4`. New unlisted promo URL is in `store/promo-video.txt`. The old spoken name was removed and the end card renamed; no new voice credits used.
- **Published and submitted on 2026-11-27 at approximately 18:48 UTC.** The owner signed in to GoDaddy and asked for the work to continue while away. The rename is complete; store approval is pending.
- App Store 1.0.2 with build 6 is **WAITING_FOR_REVIEW**, release type AFTER_APPROVAL. Both en-GB/en-US app names, copy, marketing/privacy URLs and all 32 screenshots were verified. The renamed iPhone preview is COMPLETE. Submission used `node scripts/store/asc-update.mjs 1.0.2 --submit` after the website was verified.
- Website package `artifacts/PitchSense-web-pages.zip` was uploaded and extracted in the existing `studymusictheory.com` document root. `https://studymusictheory.com/pitchsense/`, `/privacy/` and `/delete-data/` are live. All 16 deployed pages/images match their local SHA-256 hashes; the updated `/pitchline/` compatibility pages also work. Root homepage and `/support.html` have no old brand references. The native model is bundled in the apps and is not a website dependency.
- Google Play production version 1.0.2 (versionCode 4) was **committed and sent for review automatically**. Both English titles/descriptions, new promo, contact website and all icon/feature/screenshot counts were verified from a fresh API edit, which was discarded without changes. Approval/public availability is not implied by the API track status `completed`.
- Artifact checksums and paths: `artifacts/pitchsense-release-receipt.json`. Older sections below are historical release notes.
- Google Play edit `07464374583064035875` was committed successfully without `changesNotSentForReview`. Do not try to reuse it. Verification receipt: `artifacts/pitchsense-play-submission.json`.
- Apple build `9b3fa1c1-6346-4a28-b25e-abb3379d80b8` is VALID and attached to version `5ac252f3-8648-4add-8a7a-74ee281fd584`. Submission receipt: `artifacts/pitchsense-apple-submission.json`. Apple’s existing live version still shows the old name until the new version is approved.
- Website verification: `artifacts/pitchsense-website-verification.json`. No further owner action is needed for these submissions.

Working title: Harmony Trainer · package/bundle `com.studymusictheory.harmonytrainer` · web slug `harmony-trainer`

## Phases
- [x] 1. Setup, architecture, DSP core + tests, live monitor
- [x] 2. Record, segment, editable target bars, harmony generation, partial regions
- [x] 3. Overdub layers, route handling (native AudioRoute plugin), latency calibration, scoring + summaries
- [x] 4. Trainers (range, warm-ups, match, intervals, sustain, vibrato, drone), 8-lesson course, history/streaks/heatmap
- [x] 5. Settings (schema-driven, every item explained), onboarding, themes (dark/light/colour-blind), a11y basics
- [x] 6. Audio (WAV/M4A) + 9:16 video export (WebCodecs H.264+AAC → MP4; MediaRecorder fallback)
- [x] 7. Import + on-device separation (Fast DSP / Quality Spleeter ONNX via onnxruntime-web, model downloaded on first use)
- [ ] 8. Web pages (DONE, staged in web/ + artifacts/harmony-trainer-web-pages.zip), store listings, screenshots, signed builds, uploads (IN PROGRESS)

## Environment findings (2026-11-22)
- Windows 11, no Mac. iOS builds via GitHub Actions macOS runner + fastlane (pattern from ~/Projects/studymusictheory-android-complete/.github/workflows/ios.yml and ios/App/fastlane/Fastfile).
- ASC API key: ~/.appstoreconnect/private_keys/AuthKey_*.p8, config.json; scripts to reuse: ~/Projects/quiztarot/scripts/asc*.mjs.
- Play: service account ~/Keystores/play-service-account.json; script ~/Projects/quiztarot/scripts/play-publish.mjs; console bot play-console-bot.mjs for no-API bits.
- Flutter installed to ~/dev-tools/flutter (3.50.1). Android SDK at %LOCALAPPDATA%/Android/Sdk. JDK 21 = Android Studio JBR.
- Disk: ~28 GB free on C: (tight).

## Done so far
- Stack switched to Capacitor 8 + vanilla ES modules (owner: reuse existing setup) → DECISIONS.md D1. Flutter/Zig downloads abandoned.
- DSP core (www/dsp): FFT-MPM pitch + octave fix + tracker, segmentation, key detection, diatonic/chord-aware harmony, regions, scoring (+live), stability, vibrato, WSOLA stretch/pitch-shift. `npm test` → 17/17 pass (synthetic low-male/high-female vowels, weak-f0, noise).
- Audio engine (worklet capture, live pitch, recording/alignment, synced playback w/ loop/rate, guide tones, metronome, drone).
- UI shell, design system, roll renderer, SingView, home, monitor (verified end-to-end in headless Chrome with fake-mic WAV: artifacts/monitor.png).
- Test tooling: scripts/serve.mjs (port 4190), scripts/shot.mjs (Chrome + fake mic). NOTE: in Git Bash export MSYS_NO_PATHCONV=1 before passing /routes.

## Native
- Android: android/ (Capacitor), upload key ~/Keystores/harmony-trainer-upload.keystore (+ .secret DPAPI, + certificate .pem). Release build: scripts/store/build-android-release.ps1. Emulator AVD `ht-test` (port 5584, -gpu host). Native check: scripts/android-check.mjs → artifacts/android/.
- iOS: ios/ (Capacitor SPM), AppDelegate.swift holds audio session + AudioRoute plugin + AppViewController. PrivacyInfo.xcprivacy added. Needs Mac CI build.

## 2026-11-22 later: owner feedback round
- Owner: don't worry about GitHub billing; prep only. Repo 2c00l/harmony-trainer (private) pushed, iOS secrets set, workflow `.github/workflows/ios-release.yml`.
  When Actions minutes are available: `gh workflow run ios-release.yml -f upload=true` (needs the App Store Connect app record first).
- Deep bug hunt fixes: repeated-note onset timing, loop-pass scoring (take + live fill), concurrent startMic leak, iOS audio unlock on gesture,
  sink node leak, loop padding desync, speaker-bleed rejecting the singer's correct note, back/leave during a recording now keeps the take,
  5-min recording cap, no control changes mid-take, lesson preview freezing, count-in display in trainers, slider redraw mid-drag, drone/key crash,
  misleading "centred" stat with no hits.
- Streamlined UX: Home = one action + projects + "More ways to practise"; studio lands on Harmony after recording (key sheet only if ambiguous);
  tabs Harmony · Sing · Mix · Notes; extras behind "More" and "Practice tools" sheets.
- Accessibility: text size (L/XL), high contrast, colour-blind palette, reduce motion, spoken feedback (live region), perfect-note chime,
  swipe between tabs / edge-swipe back, keyboard shortcuts (? lists them), focus-trapped sheets with Esc, (i) help buttons (can be hidden in Settings).
- Test APK for the owner's phone: ~/Downloads/HarmonyTrainer-1.0.0-test.apk (release-signed with the upload key, versionCode 1).

## Next step
Waiting on owner: (1) OK to accept Play declarations + create Play app record (form pre-filled in the automation Chrome);
(2) sign in to App Store Connect in the automation Chrome (or create the app record); (3) GitHub Actions minutes for iOS builds.
Then: Play internal upload + listing, iOS build + TestFlight, store screenshots (pipeline: scripts/store/shots.mjs), web pages upload (artifacts/harmony-trainer-web-pages.zip → studymusictheory.com public_html).

## Owner feedback round 2 (2026-11-22): strip back
- Removed: Train, Learn, Progress, scoring, warm-ups, lessons, drone, calibration, Mix/layers, export, Fast separation.
- App opens on Live pitch; bottom "Add vocals" box (Record my voice / Import a song), hideable (Settings → Home screen).
- Song player (/project/:id, /project/new records first): play starts instantly from the playhead; opens just before the first sung note; drag notes / slider / ±5 s to seek; tickboxes Show harmony · Play harmony (piano) · Vocal · Music.
- Harmony settings: 11 types, octave up/down, stay in key (Settings → Harmony and on-screen Harmony button).
- Piano synth (engine.mjs pianoBuffer) replaces the old guide tone.
- Live view steadiness: tracker spike/blip rejection (jumpConfirm/onsetConfirm), roll follows a 0.4 s median with dead zone.
- Playback auto-zooms to the notes around the playhead.
- Stray-note filter (dropOutliers) fixes occasional shrill wrong notes; applied to old songs on open.
- Test APK: ~/Downloads/HarmonyTrainer-1.0.0-test2.apk (verified booting to Live on emulator). Tests 19/19.

## Owner feedback round 3 (2026-11-22)
- Player dock shrinks to one slim row (stop + time) while playing or recording.
- "Play harmony" (piano guide) removed, with its setting and the P shortcut.
- Transpose −7…+7 semitones: WSOLA pitch shift in a worker (www/audio/shift-worker.mjs, dsp/stretch.mjs restored and sped up ~50×). Notes, harmony, key and labels follow. Saved per song.
- Sing along and record: red button plays the song and records you; takes saved per song (p.takes), "My take" tickbox, Takes sheet to choose/delete, R shortcut. Take pitch line drawn in coral.
- New gear icon for Settings; folder icon for My songs.
- Settings audit: scripts/settings-check.mjs checks every control saves and every value has its effect (63/63). Fixed: mic could start after leaving Live; mic now off during playback when "Show my voice" is off; spoken feedback setting now also covers the live note readout; solfège uses flat syllables (Ra, Me…) when flats are chosen.
- QA sweep clean (fixed Import button overflow at 360 px). Tests 22/22.
- Test APK: ~/Downloads/HarmonyTrainer-1.0.0-test3.apk (signed via scripts/store/build-android-release.ps1; verified on emulator).

## Owner feedback round 4 (2026-11-22)
- Import runs in the background (core/importer.mjs): slim progress bar along the bottom of every screen with time left; "Open" when ready. First import explains it (≈3 min per minute of song, everything on the phone, nothing uploaded or stored on a server). Import screen/route removed.
- Transposed audio is saved per song (p.shiftKeys, deleted with the song); mic stays ready between plays → play starts in ~40 ms.
- Export (share icon in the player): Video (9:16 MP4), Audio M4A, Audio WAV; choose Vocal / Music / My take. mp4-muxer vendored again.
- Note names on melody and harmony bars (setting "Note names on the bars", on). New defaults: scroll speed 0.5×, Live notes on screen 30 (settings migration v2 moves old defaults).
- Tests 22/22, settings check 64/64, QA clean. APK: ~/Downloads/HarmonyTrainer-1.0.0-test4.apk.
- Round 4b: "Record the melody again" in the player (replaces the melody and its audio, keeps takes, can cancel); new setting "Keep recording after the song ends" (off); clearer message after recording. Recording flows covered by scripts/flow-recording.mjs. Settings check 65/65. APK: ~/Downloads/HarmonyTrainer-1.0.0-test5.apk.

## Round 5: deep bug and usability pass (2026-11-22)
- Player top bar: back, name, key, export, ⋯ (help, settings, rename, find the notes again, record the melody again, delete). Name no longer squeezed out on small phones.
- Notes get the screen: option rows swipe sideways instead of wrapping; fold arrow hides all but play/slider (80% of the height for notes); top bar hides while playing/recording (93%). Landscape: side panel of controls; while playing the notes fill the screen with a floating stop button.
- "Find the notes again" re-analyses the stored vocal with current mic settings (no re-isolation).
- Fixed: transposition jobs mixing amounts when tapping +/− quickly (wrong audio saved); stale transposed copies left behind; deleting a song could bring it back (pending/exit autosave); seeking or tapping the notes mid-take split the take; double tap on Record; mic failure on Record gave no message; Hz readout disagreeing with the note; silent play with every part off now explains; headphones tip once per session; model download tries the CORS-enabled mirror first; video export 720p/3.5 Mbps to stay within phone memory; takes show the transpose they were sung at.
- QA now includes a seeded song, landscape and Extra-large text, and fails if the notes get <40% of the height. All clean; settings 65/65; tests 22/22.
- APK: ~/Downloads/HarmonyTrainer-1.0.0-test6.apk

## Round 6: Pitchline publishing (2026-11-22) — RESUME HERE
Done:
- Renamed to Pitchline (com.studymusictheory.pitchline). Freeze fixes (note finding in worker, Cancel/Back everywhere, floating Back while playing), key highlighted on keyboard, tablet scaling.
- Website live: studymusictheory.com/pitchline/ (+ /privacy, /delete-data). Uploaded via cPanel UAPI from the logged-in File Manager tab.
- Google Play: app created, listing + all images via scripts/store/play-publish.mjs, all App content declarations done (IARC accepted with user's OK), 178 countries, production 1.0.0 (vc1) SENT FOR REVIEW.
- App Store: app 6838078108 created; scripts/store/asc-publish.mjs set listing (en-GB/en-US), MUSIC/EDUCATION, age rating, $4.99, 175 territories, review contact, iPhone 6.9 + iPad 13 screenshots; App Privacy "Data Not Collected" published. Paid Apps Agreement is active.
- iOS build: repo 2c00l/harmony-trainer made PUBLIC (user OK) for free mac minutes; run 45070056240 succeeded and uploaded to ASC (was still processing at 21:2x).
- Promo video: ~/Projects/app-previews (apps/pitchline.mjs recorder, spec 'pitchline-iphone' in specs.mjs, VO Jellypod episode 32689a45… Tom, vo/pitchline.mp3). out/pitchline-iphone.mp4 rendered (21 s).
Next:
1. Video fix: the import "Ready" bar stays visible in the sing/transpose/take beats — dismiss it (or record import beat last), re-record, re-render.
2. When the build is VALID: `node scripts/store/asc-publish.mjs --submit` (attaches build + submits). Also upload the iPhone preview (app-previews/asc-preview.mjs pattern).
3. Play promo: 1920x1080 version (blurred-bg composite of the iPhone video) → upload unlisted via app-previews/yt/upload.py (@lingolorerussian) → set on listing (play/set-video.mjs pattern, add com.studymusictheory.pitchline).
4. Promo code "pete": Apple can't use custom words for paid apps; generate promo codes after approval.
5. Then: football tactics app (draft in Play, ~/Projects/football-tactics-academy).
- 2026-11-22 late: iOS 1.0.0 (build 3) SUBMITTED, Waiting for Review (China mainland removed: new apps there need a security assessment + AIGC filing; asc-publish.mjs keeps it off). iPhone app preview uploaded. Play promo video https://youtu.be/kwNUZNwNab8 (unlisted, @lingolorerussian) set on en-US/en-GB listing; Play review still in progress. Video source: ~/Projects/app-previews (apps/pitchline.mjs, spec pitchline-iphone, out/play/pitchline.mp4).
- Football Tactics Academy: iOS 1.5.2 live (Ready for Sale). Android 1.5.2 in review since 20 Nov (it had been resubmitted 6 times, each cancelling the last; leave it alone).
- Remaining: after Apple approves, generate promo codes (Apple can't do a custom "pete" code for paid apps).
- 2026-11-22 night: Spleeter model now BUNDLED (www/models/vocals.fp16.onnx, MIT, credit in Settings); app works fully offline. Android vc2 (25 MB) sent for review (review restarted, user OK'd). iOS build 4 swapped in via scripts/store/asc-swap-build.mjs and resubmitted. Privacy page updated live ("the app does not use the internet").
- 2026-11-23: Apple replied "Guideline 2.1 - Information Needed" (asked for a physical-device screen recording, purpose/audience, setup, external services, regions, third-party material). Replied in ASC with plain-language answers (no recording; owner has no iPhone/iPad), then resubmitted via scripts/store/asc-resubmit.mjs --go → WAITING_FOR_REVIEW and put the same text in App Review notes (store/review-notes.txt → scripts/store/asc-review-notes.mjs; asc-publish.mjs now reads it). Waiting on Apple. NOTE: replying alone does not requeue a Rejected version; it must be resubmitted.
  If Apple asks again for the recording: make a development/ad-hoc-signed IPA via CI (App Store-signed builds won't install on device clouds), owner signs up for a Sauce Labs free trial (28 days, real devices, no card), record ~90 s on a real iPhone (launch → Live → Record my voice → harmony → Import a song → transpose → take → export; remote phone has no mic, so lean on Import), attach to the ASC reply.
  Lesson: install each iOS build via TestFlight on a real device before submitting.

## Round 7: owner feedback (2026-11-26)
- Video export crashed the app around 9–10% on the owner's phone (screen flashes black, app closes). Likely cause: the encode loop only paused once when the encoder fell behind, so frames (each a full 720×1280 image in GPU memory) queued without limit on a phone's slower hardware encoder until the GPU ran out of memory. Now it waits until the queue is ≤2 and flushes every 2 s (www/screens/export-video.mjs). Desktop export unchanged (flow-import-export OK). scripts/android-export.mjs runs a long export on a device/emulator and watches that the process survives. NOT yet confirmed on the owner's phone.
- Playing: the slim dock now has stop + timeline + time (drag the timeline to jump, keeps playing; hidden while recording a take). Landscape floating pill gets the timeline too. scripts/flow-playing.mjs checks it.
- Pitch line: no more tall vertical strokes from octave flips. Drawing only (ui/roll.mjs pathFrames): splits the line at frame-to-frame leaps > 3 semitones and drops short blips (< 30 ms, or < 120 ms that return to where they left), bridging over them. Note finding/harmony untouched.
- Deferred (owner: another time): separating two lead singers (e.g. Fairytale of New York). Spleeter only splits vocals from music; telling two voices apart needs a different model or a manual "split by pitch range/time" tool.
- Released as 1.0.1 (owner OK, 2026-11-26). Test APK: ~/Downloads/Pitchline-1.0.1-test9.apk. Tests 22/22, QA clean, recording flow OK.
- iOS 1.0.0 had been APPROVED and is live (Ready for Sale) — promo codes can now be generated.
- Android: 1.0.1 (vc3) committed to production via play-publish.mjs production --release-only (replaces vc2 that was still in review). Release notes from store/whats-new.txt.
- iOS: CI run 45880018240 → build 5 → scripts/store/asc-update.mjs 1.0.1 --submit (creates the version, What's New, review details, attaches build, submits). 1.0.1 WAITING_FOR_REVIEW. Next update: bump versions, run CI, then asc-update.mjs <ver> --submit.
