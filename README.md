# CA Inter Daily

An offline Android study app for the ICAI CA Intermediate exam (new scheme, direct entry), built the same way as the APFC Daily app: one new study day every morning, with notes cards, flashcards, spaced review, tests, retention papers, a Target tab with reminders, and an in-app **Check for updates**.

Plan: Group I in September 2027, Group II in January 2028. Day 1 is Monday 28-12-2026.

## How it fits together

| Path | What it holds |
| --- | --- |
| `content/app/` | The app page in modules (v3.0): `shell.html` (markup, `@@include` lines), `css/`, and `js/` (00-prelude … 99-close, loaded in that order). `make_app.sh` joins them and injects the days. Tabs: Today, Learn, Review, Tests, Progress; Settings and Target in the menu. |
| `ids.py` | Gives every question and flashcard a permanent id (run by `make_app.sh`); saved progress is keyed by these ids. |
| `content/dayNN.md`, `content/dayNN_q.json` | One study day: notes cards, and flashcards plus question sets. Format: `FORMAT.md`. |
| `content/days.tsv` | One line per day: number, title, meta line with the date (dd-mm-yyyy). The Target tab plans each day on that date. |
| `content/extras/` | Optional reading dossiers for the menu (`extras.tsv`). |
| `src/in/anand/cainter/` | Android shell: WebView, updater, reminders. Top-level classes only, no lambdas. |
| `tools_src/` | APK packer (`mkapk.py`, holds the manifest), signer (`Sign.java`), `fetch-tools.sh`. No Android SDK needed. |
| `res/icon.png` | Launcher icon. |

## Daily pipeline

1. **05:45 IST, notes run**: writes `dayNN.md` and `dayNN_q.json`, runs `lint_day.py`, then `bash push_day.sh dayNN.md dayNN_q.json` (commits to `main`).
2. **06:45 IST, build run**: `bash pull_day.sh NN`, bump `VERSION`, `./make_app.sh`, `python3 check.py NN`, `./build.sh`, `bash sync_repo.sh`.
3. `sync_repo.sh` calls `publish_live.sh`, which force-pushes one commit to the branch `live` with `version.json`, `index.html` and `CA-Inter-Daily.apk`. The phone reads them from raw.githubusercontent.com (this repo is public, so no token is in the app).
   - Only the page changed: the app swaps in the new page and keeps progress.
   - `SHELL` in `Updater.java` went up: the app downloads and installs the new APK.

## Build

```
./make_app.sh                       # content -> assets/index.html
CHROME=/opt/pw-browsers/chromium python3 check.py     # smoke test at phone width (pip install playwright markdown)
KEYSTORE=/path/cainter.p12 KEYSTORE_PASS=... ./build.sh   # signed CA-Inter-Daily.apk
```

The signing key and its password are kept outside this repository. Every build must use the same key, or Android refuses the update.

The first version (v1.0, a static question bank of 317 MCQs) is in commit `997c528`. The daily runs reuse its questions on the matching chapters.
