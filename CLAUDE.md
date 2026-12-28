# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Lastly is a personal, single-page web app that remembers when an infrequent chore was last done and when it is due again. Plain HTML/CSS/JS with no build step, no backend and no dependencies. It must keep working when `index.html` is opened directly from disk, so scripts are classic `<script>` tags, not ES modules.

UI text, code comments, test names and the README are all in Vietnamese; keep new ones in Vietnamese too.

## Commands

Requires Node 18+. There is no linter and nothing to install.

```bash
npm test                                                        # all tests (node --test)
node --test test/dates.test.js                                  # one file
node --test --test-name-pattern='levelOf' test/dates.test.js    # one test, by name
npm run version                                                 # re-stamp ?v= hashes in index.html
```

**Run `npm run version` after any edit to `style.css`, `dates.js` or `app.js`.** `index.html` loads each with a `?v=` content hash so browsers don't mix new files with cached old ones, and `test/version.test.js` fails when a hash is stale. The three file names are hardcoded in the regex in `version.js`, and the count of 3 in that test; adding another script or stylesheet means updating both.

GitHub Pages serves the `main` branch at https://giabao2610.github.io/lastly/. Keep `.nojekyll`: without it Pages turns the `.md` files into web pages whose default theme loads a script from cdnjs, on an origin shared with the sibling apps and their saved data.

## Architecture

- `dates.js`: all date and status logic, with no DOM access. It defines a global `Dates` for the browser and also sets `module.exports` for the tests. It must load before `app.js`.
- `app.js`: everything else (state, rendering, dialog, toast/undo, backup). It has no automated tests, so check UI changes in a browser.

### Data

An item is `{ id, name, last, every, unit }`. `last` is a `"YYYY-MM-DD"` string in local time; `unit` is `day|week|month|year`; `every: null` means "just remember the date", with no due date. Dates stay as strings everywhere, and arithmetic goes through UTC inside `dates.js` so daylight saving can't shift a day.

`localStorage["lastly:v1"]` and the exported backup file share one shape, `{ version: 1, items }`, and both are read through `Dates.clean()`. It drops invalid items, rebuilds each one from a fixed list of fields and renumbers ids. A new item field that isn't added to `clean()` therefore disappears on the next load.

### State and rendering

- `items` is replaced, never mutated. User edits go through `change(next, text)`, which calls `show(next)`, shows a toast with one-level undo (it holds the previous array), then saves. Saving comes last so that a storage-failure message replaces the success toast.
- `render()` rebuilds the whole list, so focus inside it is lost; the ✓ handler restores it explicitly. `show()` wraps it to animate rows from their old position and highlight the one changed item, which it finds by object identity, so leave unchanged items as the same objects.
- `ui` is a map of every element with an `id` in `index.html`, keyed by that id (`ui['toast-text']`).
- Item names are user input: insert them through `el()` (which uses `textContent`). `innerHTML` is only for the constant SVGs in `ICONS`.

### Couplings across files

- Urgency levels `due|soon|later|none` come from `Dates.levelOf()`, and are matched by `GROUPS` in `app.js` (section order and labels) and the `.is-*` classes in `style.css`. The "soon" rule (a quarter of the period left, at most 14 days) is also described in the README.
- `app.js` colors the headline as due when the text from `Dates.headline()` starts with a digit, so rewording that text can break the styling.
- Row layout is stacked on phones and becomes columns at 820px. The period and last-done date only show in the wide layout; on phones they are in the edit dialog. Deleting is only possible from the edit dialog, on purpose: a delete button on the row was too easy to hit by mistake.

`ROADMAP.md` lists ideas deliberately not built yet.
