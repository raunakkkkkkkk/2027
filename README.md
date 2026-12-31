# A letter for 2027

A candlelit countdown and a personal letter for Aartii. The seal becomes available at **1 January 2027, 12:00 AM India Standard Time**. This is 31 December 2026 at 18:30 UTC.

## Open it

Double-click the supplied `index.html` in the standalone download, or open `outputs/index.html` after building. It includes the pictures, fonts, sound code and application. The `index.html` at the root of the **source project** is Vite’s development entry point and needs the development server.

Choose **Sound off** to enable the room tone, ticking, bell and paper sounds. Drag the envelope with a mouse or finger. Once midnight arrives, click or tap the heart seal. Use Tab to focus a control, Enter or Space to activate it, and the arrow keys to nudge the focused envelope. The letter scrolls. Close it with the × button, Escape or a click outside the paper. Press the seal again to reread it. Reduced motion follows the operating system setting.

## Run the source

Use Node.js 22.12 or newer with npm. In the extracted project directory, run

```sh
npm ci
npm run dev
```

Open the local address Vite prints. React, TypeScript, GSAP and CSS power the page. No accounts, environment variables or backend are needed.

## Build and deploy

```sh
npm run build
npm run preview
```

Publish the **contents of `dist/`** to a static host with `index.html` at the root of the site. Keep the `assets/` folder intact. For a Git-connected host use `npm run build` as the build command and `dist` as the publish directory. Relative paths also support a subdirectory. The build additionally creates a single portable `outputs/index.html` which can be served by itself on a host allowing inline scripts and styles.

The local clock determines when the envelope opens. The code compares the absolute timestamp `2027-01-01T00:00:00+05:30` with `Date.now()`, so time zones do not affect the deadline. A sleeping or backgrounded browser can delay the transition until it resumes. The clock resynchronizes on focus and visibility changes.

**Privacy** — The letter ships inside the page. Someone with the file or site address can inspect it or change the device clock to read it early. Share it only with the intended reader if privacy matters. No page data is uploaded by the application.

## Test

```sh
npx playwright install chromium
npm test
```

The tests start a private Vite server and exercise desktop and mobile layouts, the lock and unlock across time zones, sound, drag, opening and closing, keyboard and touch, reduced motion and exact message text. They save screenshots to `work/`. To test a specific build, set `BASE_URL` to its full URL before running `npm test`. Clock control exists only in the test browser.

## Files

- `src/message.txt` preserves the supplied wording and spacing. Its digest is checked by the test suite.
- `src/Countdown.tsx` contains the fixed deadline and timer.
- `src/Envelope.tsx`, `src/motion.ts` and `src/opening.ts` control the physical layers.
- `src/Letter.tsx` renders the reading view. `src/sound.ts` synthesizes the effects.
- `ARTWORK.md` records the local image assets and prompts. The build includes dependency and font notices in `dist/THIRD-PARTY.txt` and in the portable page.
