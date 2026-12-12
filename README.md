# Focus

A minimal focus timer with a task list, for studying and self-organized work. It runs in the browser, installs on a phone like a normal app, works offline and never sends your data anywhere.

**Live app: https://magiekaeding-gif.github.io/Focus/**

## What it looks like

Pure black screen, white lines, and everything drawn in dots. In the middle is one big dot-matrix number: the time of day, or the countdown of the task you are working on. A row of dots under it shrinks as time runs out. At the bottom, two buttons are always within thumb reach: your tasks, and the settings.

## What it does

- **One task at a time.** Start a task from your list. It can have a countdown (for example 45 minutes) or no timer at all. The title and note of the running task can be edited right on the main screen.
- **Tasks with colors and notes.** Add tasks with a title, an optional note, a duration (`45`, or `1:30` for hours and minutes) and a color tag. Quick buttons set 25, 45, 60 or 90 minutes.
- **Breaks.** One tap starts a break. Its length is a setting (5 to 30 minutes). When the break ends, you return to the task you left.
- **Hold to confirm.** Actions that should not happen by accident, like completing a task or adding 5 minutes, need a 3-second hold. A ring of dots fills while you hold; if you let go too early, the app reminds you to hold.
- **Paused and upcoming tasks.** Switching tasks asks whether to pause or complete the current one. Paused tasks keep the time they had left.
- **History with focus time.** Completed tasks are listed by day with the time you actually spent. The clock screen shows how long you have focused today. History tasks can be added back to your list.
- **Alerts and screen.** A soft bell and vibration when a timer ends (both can be turned off). The screen stays on while a task or break runs, so the timer is reliable.
- **Undo instead of "are you sure?"** Deleting a task or clearing the history can be undone.
- **Offline and private.** No account, no tracking and no network requests at all. Everything is stored in your browser.

## Install it

The app is a Progressive Web App (PWA). Nothing is downloaded from an app store.

**Android (Chrome):** open the live app link, tap the ⋮ menu, then **Install app** (or **Add to Home screen**). It then opens full screen from your home screen.

**Desktop (Chrome, Edge, Brave):** open the link and use the install icon in the address bar.

It was built for and tested on Android with Chrome. Other browsers may work but are untested, including Safari on iPhone (which has no screen wake lock in older versions).

## How it works

The app is always in one of three modes: **clock** (nothing running), **task** (one task is active) or **break**. The countdown is based on a fixed end time, not on counting seconds, so it does not drift and stays correct if the browser slows the page down. If you close the app while a countdown runs, it keeps running: when you open the app again, the time that passed has been counted, and if the time ran out you see the "Time is up" message.

Time spent is added to the active task and to a per-day total while a countdown runs (or while a task without a timer is open). Time while the app is closed is only counted for tasks with a countdown.

Saved data is checked when it is loaded, so damaged or outdated data cannot break the app. Your data lives in `localStorage` under the key `focus-v1`. Clearing the site data in your browser removes your tasks.

## Privacy

There is no account, no analytics, no tracking code and no network request. Tasks, history and settings are stored only in your browser on your device. Fonts are bundled with the app.

## Run it yourself

No build step and no dependencies. Serve the folder with any static web server (a service worker needs `http://localhost` or `https://`):

```bash
git clone https://github.com/magiekaeding-gif/focus.git
cd focus
python3 -m http.server 8000
# open http://localhost:8000
```

**Publish your own copy for free with GitHub Pages:** fork or copy the repository, then go to *Settings > Pages*, choose *Deploy from a branch*, branch `main`, folder `/ (root)`. Your app appears at `https://YOUR-NAME.github.io/REPOSITORY-NAME/`.

**Updating:** after changing files, change the version name `V` at the top of `sw.js` (for example `focus-v2`). Phones then download the new files, and the app shows "Update ready. Reload".

**Tests:** the helper code and the saved-data validation have unit tests. With Node.js installed, run `npm test` (no packages needed).

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page structure: main screen, dock, tasks and settings pages, dialog |
| `styles.css` | All styling (dotted outlines, colors, layout) |
| `app.js` | The user interface and the timer logic |
| `lib.js` | Small pure helpers: time formatting, duration parsing, text escaping |
| `store.js` | The saved state and its validation |
| `alert.js` | Bell sound, vibration and the screen wake lock |
| `icons.js` | The dotted icon set |
| `sw.js` | Service worker: offline support and caching |
| `manifest.webmanifest` | Install information (name, icons, colors) |
| `icons/` | App icons |
| `fonts/` | Bundled fonts, so the app looks the same offline |
| `tests/` | Unit tests (`npm test`) |
| `docs/` | Design guide |

Plain HTML, CSS and JavaScript (ES modules). The code is commented, starting with the header of each file.

## Design

The look is a minimal dot-matrix style: black background, white lines, red and blue as the only accents. It is the same design language as my [Weather app](https://github.com/magiekaeding-gif/weather). The rules are written down in [docs/DESIGN.md](docs/DESIGN.md).

## About this project

This project was made with AI. The idea, the features, the way it works and every design decision come from the repository owner, [@magiekaeding-gif](https://github.com/magiekaeding-gif), who built the first version of this tool with AI help for their own studying, used it daily, and directed this redesign. All code, the redesign and the documentation were written by **Claude**, an AI assistant from Anthropic, in conversation with the owner. The owner did not write the code by hand, and the code has not been reviewed by an independent developer. The unit tests and a browser test run by the AI cover the main behavior, but the app may still contain mistakes or unhandled cases. Issues and suggestions are welcome.

## Credits and licenses

- Code: [MIT License](LICENSE).
- Fonts: Doto and Space Mono, both under the SIL Open Font License 1.1. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- The visual style is inspired by Nothing's design language. This project is not affiliated with Nothing.
