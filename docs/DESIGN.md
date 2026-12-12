# Design guide

The visual language of Focus, written down so the app stays consistent and so new apps in the same style can reuse it. It is plain CSS in `styles.css` and dotted SVG icons in `icons.js`.

## Principles

1. **Black, white, gray.** A black background (good on OLED screens), white for lines and text, gray for secondary text. Color is used sparingly and always means something.
2. **Dots instead of strokes.** Numbers use a dot-matrix font, icons are drawn with dots, the progress bar is a row of dots, and the hold buttons fill a ring of dots.
3. **One thing at a time.** The main screen shows one big number and only the buttons that make sense in the current mode.
4. **One outline rule.** Solid outlines on the main screen and on everything that floats above it: the dock, the buttons, dialogs with their fields and buttons, and messages. Dotted outlines on full pages (Tasks, Settings). Never mix the two on one screen.
5. **Within thumb reach.** The dock with Tasks and Settings sits at the bottom of the screen.

## Colors and fonts

| Token | Value | Use in Focus |
| --- | --- | --- |
| Background | `#000000` | Everything |
| White | `#ffffff` | Lines, text, the white part of the progress dots, selected buttons |
| Gray | `#9a9a9a` | Secondary text, notes, the used-up part of the progress dots |
| Blue | `#4a6bff` | The break countdown, so a break looks different from a task at a glance |
| Red | `#ff2e36` | Action words in messages (Undo, Reload) and as a task tag color |
| Task tags | gray, red, blue, green `#7fe08a`, yellow `#ffd23f` | Small dots that tag a task. They carry no status meaning |
| Numbers font | Doto Bold | The big time, the session timer, counts, page titles |
| Text font | Space Mono 400 and 700 | Labels, notes, buttons |

Blue on black is a low-contrast pair, so it is used only for the large dot-matrix break time, never for long text.

## Shapes and sizes

| Item | Value |
| --- | --- |
| Outline | 3 px, 12 px corner radius |
| Hold and tap buttons on the main screen | 68 px squares |
| Dock buttons | 56 px high |
| Touch targets everywhere else | at least 44 px |
| Progress dots | 6 px pitch, 4 px high |
| Big time | `clamp(44px, 14.5vw, 104px)` |

## Components

- **Big time:** the time of day, a task countdown or a break countdown, in the dot-matrix font. It turns blue during a break.
- **Progress dots:** a fixed row of dots under the time. The white dots are the time that is left; the gray dots are used up. The dots never move, only their color changes, like paper behind holes.
- **Tap button:** a solid-outline square with a dotted icon and a short label. Used for Break.
- **Hold button:** the same square, for actions that should not happen by accident (+5 minutes, Complete, End break). Inside it a ring of 24 dots lights up one after another while it is held for 3 seconds. Releasing early shows the message "Hold the button for 3 seconds."
- **Dock:** a Tasks button with the number of waiting tasks, and a Settings button.
- **Pages:** Tasks and Settings open full screen over the main screen. The Android back button closes them.
- **Task row:** a dotted card with a color tag dot, the title, a gray line with the note and duration, and an edit button. Tapping the row starts the task.
- **Dialog:** a solid outline on a dimmed black backdrop, a close button in the corner, the main action filled white. Used for the task form, "Time is up", "Break over" and "Switch task".
- **Message (toast):** a small solid card above the dock, optionally with an action word in red such as Undo.
- **Segmented control:** buttons in a row; the selected one is filled white.

## Behavior rules

- Actions that cannot be taken back easily need a 3-second hold.
- Deleting a task or clearing the history is undoable, instead of asking "are you sure?".
- Settings apply immediately. There is no save button.
- The countdown is based on a fixed end time, so it stays correct when the app is in the background or closed.
- The screen stays on while a task or break runs (can be turned off in Settings).

## Starting a new app in this style

Copy these files as the base and replace the content: `index.html` (page skeleton), `styles.css` (the tokens above), `icons.js` (icon helper), `manifest.webmanifest`, `sw.js` (offline shell and versioned cache), the `fonts/` folder, and the update prompt at the bottom of `app.js`. Give every app its own cache name (`V` in `sw.js`) and its own localStorage key prefix (`focus-` here), because apps hosted under the same GitHub account share one browser storage area.
