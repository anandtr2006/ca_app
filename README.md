# CA Inter Prep

An offline Android practice app for the ICAI CA Intermediate exam (new scheme): six papers, spaced-repetition MCQ review, flashcards, timed mocks and a 55-week study roadmap (Group I in September 2027, Group II in January 2028).

The app is a small web app (HTML, CSS, JavaScript) inside a one-screen Android WebView. Progress is saved on the phone only (`localStorage`); the More tab has a backup code.

## Layout

| Path | What it holds |
| --- | --- |
| `app/assets/index.html` | App shell; defines the `Q()` and `F()` helpers |
| `app/assets/app.js` | Screens: Today, Papers, Mock, Roadmap, More; review scheduling |
| `app/assets/syllabus.js` | Papers and chapters |
| `app/assets/roadmap.js` | Start date, phases and weekly tasks |
| `app/assets/data/p1.js` to `p6.js` | Question bank, one file per paper |
| `app/assets/data/flash.js` | Flashcards |
| `app/src/` | Android activity (WebView wrapper) |
| `app/icon.png` | Launcher icon |
| `scripts/` | APK packer and signer (no Android SDK needed) |

## Adding questions

In the paper's data file:

```js
Q(p, "as1", "Question text?", ["Option A", "Option B", "Option C", "Option D"], 1, "Explanation.");
F("P1", "as1", "Card front", "Card back");
```

- The second argument is a chapter id from `syllabus.js`.
- The answer index counts from 0 as written. The app shuffles option order per question, so you can always put the right answer anywhere.
- A question's progress is keyed on its text, so editing the wording resets that one question's review history.

Open `app/assets/index.html` in a desktop browser to check changes before building.

## Building the APK

Needs JDK 17 or later, Python 3 and curl.

```sh
KEYSTORE=/path/to/cainter.p12 KEYSTORE_PASS=... ./build.sh 2 1.1
```

- Raise the version code (first argument) on every release, or Android will refuse to update.
- Sign every release with the same key, or the phone will not install it over the old app. The key is not in this repository: it is kept in the CA Exam project files (`ca-inter-app/signing/cainter.p12`). Never commit it.
- The script downloads `android.jar` (API 16 stubs), `dx` and `apksig` from Maven Central into `tools/`, builds `classes.dex`, writes the binary manifest and a one-entry resource table by hand (`scripts/mkapk.py`), and signs with APK Signature Scheme v2. Minimum Android 7.0, target API 34.

## Content notes

Questions follow the ICAI syllabus for the May 2027 / September 2027 / January 2028 exams. Income-tax questions use the Income-tax Act, 2025 (tax year 2026-27). Rates and thresholds were current in December 2026: check them against the ICAI statutory update for each attempt.
