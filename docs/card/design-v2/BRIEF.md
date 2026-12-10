# Design v2 brief: make the schedule card beautiful, fluid and touch-native

## What exists (v0.2.x, works, user likes the function)
- Lit 3 + TypeScript card bundled into a Home Assistant custom integration. Source: `frontend/src/` (`model.ts` pure schedule model + edit ops, `card.ts` glance card, `editor.ts` lazy editor, `shared.ts`). Build: `frontend/build.mjs` (esbuild, code-split). E2E harness with a mocked `hass`: `frontend/e2e/` (`pnpm e2e` via `npx -y pnpm@10.34.9`), screenshots in `frontend/e2e/out/shots/` (look at them: glance/editor/review at 280/360/768/1280 px).
- Earlier design trail: `docs/card/BRIEF.md`, `docs/card/proposals/*`, `docs/card/reviews/*`, `docs/card/DECISION.md`.
- Data: a weekly heating schedule, 5–9 setpoints/day, times on a 15-min grid, temps shown to 0.5 °C (raw floats stored). Day "0" = Monday. Card shows today + 6 days.

## What the user said (verbatim intent)
"Functional and works very well, but it misses some touch of design. No transition, no animation. Something like framer motion, perfectly integrated." They pointed at NLE's own web dashboard (a saved web archive) as a reference for touch: "bubbles or markers which, once touched and kept down while slowly sliding, are not oversensitive, but let me slowly increase and decrease temperature for any given time window." That reference is NOT mobile-comfortable; they want something BETTER, not a copy. "A UI so smooth it feels like Adobe Flash in 2010: click something, it spawns something else that grows as you need it and shrinks when you don't." Fully responsive at whatever resolution.

## Reference material (local, read-only)
- NLE dashboard web archive, extracted: a local extract (not in the repo) (`main.html` + `sub*.js`, minified). You may read it to understand their schedule-editing interaction (markers, drag-to-change-temperature). It is the user's own page: do NOT copy device IDs, serials, schedule values, names or any personal data into anything you write.

## Hard constraints
- Edits stay preview-only: the editor produces edit ops; `preview_set_schedule` returns the would-be PUT. Nothing is ever sent. Don't propose writing.
- Don't touch Home Assistant, the network APIs or any API key. Don't modify `frontend/src/`, the integration, git, or anything outside your own output paths below.
- Runs inside HA's frontend: Lit/web components, shadow DOM, HA theme CSS variables, light + dark themes, HA companion apps (iOS WKWebView, Android WebView), kiosk tablets. No React unless you argue it is truly worth it (bundle + integration cost).
- Accessibility must not regress: keyboard, screen reader, `prefers-reduced-motion`, 44 px targets.
- Bundle budget today: card ≤ 20 KB gzip (currently 12), editor ≤ 35 KB gzip (currently 9). You may argue for raising it, with numbers.

## Output
Write ONE report to `docs/card/design-v2/<your-slug>.md` (public repo: no personal data). Optionally a self-contained prototype under `docs/card/design-v2/prototypes/<your-slug>/` (plain HTML/JS/CSS, may import lit/motion from `frontend/node_modules` via relative path or inline; must open from a local static server) plus screenshots you took with Playwright (Chromium is at `~/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`; `playwright-core` is in `frontend/node_modules`).
Report shape: 1) your top ideas, concrete (what the user sees and touches, timings, easing, sizes), 2) how to build each in this stack (APIs, libraries with gzip sizes), 3) risks/trade-offs, 4) a ranked shortlist: must / should / skip. Be opinionated and specific; sketches in ASCII are welcome. Under 2,500 words.
