# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [3.0.8] - 2026-12-29

Fix release: opening hours that could be erased, and phones. **Upgrading from v3.0.7:** no API release and no
build setting to change.

### Changed

- On large screens (from 1536 px), lists, forms and the employee's pages stay within 1280 px, in the centre: a row's
  buttons were up to 2000 px from its name. The planning calendars still use the full width.

## [3.0.8] - 2026-12-29

Fix release: opening hours that could be erased, and phones. **Upgrading from v3.0.7:** no API release and no
build setting to change.

### Changed

- On phones and tablets, every button, field, list and switch is at least 44 px where it is tapped, for employees,
  managers and admins; some were 22 px wide. The planning bars keep their height and show more of the week.

### Fixed

- On phones, the store configuration page fits the screen: "Save hours", the closing times and the buttons to edit
  and delete a coverage requirement were off the screen and could not be reached.
- On phones, the print button of "Download my schedule" is no longer half off the screen.
- "Opening hours" on the store configuration page no longer stays empty when the list of days arrives after the rest
  of the page.
- When a store's opening hours cannot be loaded, the configuration page says so and offers to try again. It showed
  every day as closed, and saving then erased the store's hours.

## [3.0.7] - 2026-12-29

Fix release: refused saves, field names and the rules page in French. **Upgrading from v3.0.6:** no API release
and no build setting to change.

### Fixed

- Screen readers announce every form field by its label and every icon button by its action. A list was
  announced by the value chosen in it, and a date by its example.
- The scheduling rules (list, form, messages and deletion), the swap request form and the tooltip of the button
  that hides the publishing page's panel are in the user's language.
- The "Optimize" panel's accept and dismiss buttons show their tooltips.
- A rule, a leave request or a template that the server refuses is shown as not saved: the form said "Saved".
  The planner no longer says "Saved" all the time.
- A rule that could not be switched on or off in the list says so, and its switch goes back. Two quick clicks
  count as two.
- A rule opened again after its changes were cancelled or refused shows its saved values, not those changes.

## [3.0.6] - 2026-12-29

Fix release: start dates. **Upgrading from v3.0.5:** no API release and no build setting to change. Start
dates already saved are not corrected.

### Fixed

- The start date of an employee or a manager is saved as picked: in Belgian time it was saved a day early.

## [3.0.5] - 2026-12-29

Fix release: planning, tablets and readable text. **Upgrading from v3.0.4:** no API release and no build
setting to change.

### Added

- "Publishing" in the manager's menu: the page that generates and publishes a week had no link.

### Fixed

- Statuses (shift, week, leave, swap), positions, job titles in the lists and forms, the swap request, the
  menu buttons, the buttons above the manager's schedule and the examples in form fields are in the user's
  language.
- The planner shows approved leave, public holidays and exceptional closures again: in Belgian time their bands
  were missing, and the marks beside the employees' names were those of the day before.
- The generate dialog counted one week too many.
- On the publishing page, the calendar's own arrows and "today" button change the whole page's week. They only
  moved the calendar, so "Publish Week" could publish another week than the one shown.
- In day view, moving to a day of another week no longer jumps back to that week's Monday.
- Every button of the planning toolbar is on screen, from phone to computer: up to 870 px of it was cut off. On
  a phone or tablet, the display layers are in the side panel.
- Publishing or editing a published week no longer promises a notification: none is sent.
- On a tablet held upright, managers and admins have the full width of the screen: the side menu opens from
  the top bar, as on a phone.
- The previous and next arrows of the coverage page have a name for screen readers.
- The version at the bottom of the menu no longer starts with "vv".
- Text can be read on every page of the app: grey, blue, orange, green and red text and the coloured buttons are
  darker, for a contrast of at least 4.5:1.
- The app uses the full width of the screen: it stopped at 1126 px, with larger text on computers and a dark
  background around it when the computer was in dark mode. The starter template's leftover styles are gone.

## [3.0.4] - 2026-12-28

Fix release: phones and tablets. **Upgrading from v3.0.3:** no API release and no build setting to change.

### Fixed

- Employees on a phone or tablet can sign out and change language, from a new "Account" button in the
  bottom bar; neither was possible below 1024 px. Managers and admins can change language from the
  phone menu.
- The days of "My week" can be picked from the keyboard and are announced by screen readers, as are
  the previous and next week arrows.
- On a phone or tablet, "My week" shows the seven days in one row, so the first shift is in view without
  scrolling, and the buttons on the employee pages are at least 44 px high.
- Job titles on the employee pages, the quick-assign sheet and the monthly schedule are in the user's
  language.

## [3.0.3] - 2026-12-28

Fix release. **Upgrading from v3.0.2:** no API release and no build setting to change.

### Fixed

- A platform admin who signs in lands in the admin area. They were left on the public home page, as if
  signed out.

## [3.0.2] - 2026-12-28

Fix release. **Upgrading from v3.0.1:** deploy API v4.0.3 first; no build setting to change.

### Changed

- Docs: `CLAUDE.md` describes a change from start to merge, how Graphify and the plugins are used, and
  the date and scheduling pitfalls.

### Fixed

- The planner offers "Publish week" again when a published week holds draft shifts, as after a
  regeneration. Needs API v4.0.3.

## [3.0.1] - 2026-12-28

Security release. **Upgrading from v3.0.0:** no API release and no build setting to change.

### Security

- `vue-i18n` 11, `axios` and `follow-redirects` updated: fixes the high-severity advisories `npm audit`
  reports in the production dependencies.

## [3.0.0] - 2026-10-01

Sign-in through the API's Backend-for-Frontend: needs API v3.0.0, deployed first, and Caddy
sending `/api/*`, `/bff/*` and `/auth/*` on this host to the API. Build without
`VITE_API_BASE_URL` or `VITE_AUTH_*` (delete stale `.env.production` / `.env.*.local`).

### Changed

- Sign-in through the backend's Backend-for-Frontend: the SPA navigates to `/bff/login`, reads
  `GET /bff/session`, keeps the CSRF token in memory and calls its own origin with
  `X-CSRF-Token` on unsafe methods; no token, PKCE code or auth data in browser storage, no
  `/callback` route, no `VITE_API_BASE_URL`/`VITE_AUTH_*`. Invite links sign in back to
  `/claim/<token>`. The build sets `connect-src 'self'`; `npm run dev` proxies `/api`, `/bff`
  and `/auth` (report rows S2, S3).

### Added

- Repository kit for the public release: README rewritten (badges, accurate security,
  environment, testing and deployment sections), AGPL-3.0 licence, `CONTRIBUTING.md`,
  `SECURITY.md`, `CODEOWNERS`, pull-request and issue templates, and a release workflow that
  publishes a GitHub Release from a `vX.Y.Z` tag and its changelog section.

- `CLAUDE.md` (sources of truth, hard rules, local gate, git workflow) and this changelog.
- CI (`.github/workflows/ci.yml`): typecheck, i18n lint, unit tests, build, Playwright e2e.
- `.nvmrc` (Node 24).

### Changed

- Dependencies updated to their latest release within the current major versions (`npm
  update`): Vue 3.5.43, Vite 8.3.1, vue-tsc 3.3.11, Playwright 1.63, FullCalendar 6.1.21, and
  the rest of the lockfile. Major-version upgrades come in their own pull requests.

- `scripts/push.sh` reads the VPS address (`SSH_USER`, `SSH_HOST`, `SSH_PORT`) from the
  environment or `~/.config/parashift/deploy.env` instead of the repository.

### Fixed

- High-severity advisories in production dependencies (axios, form-data, nanoid, postcss):
  `npm audit fix`. CI now fails on a high or critical advisory in production dependencies.

- `npm run lint:i18n` runs: ESLint, `vue-eslint-parser` and `@typescript-eslint/parser` are
  dev dependencies, so `.vue` files parse. The 16 existing warnings are capped.
