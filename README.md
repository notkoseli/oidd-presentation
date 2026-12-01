# What's It Worth? — a three-sided poll

A small poll website with no dependencies. Participants pick **Side A**, **Side B** or **Side C** on the home page; a link at the bottom opens the live results.

| Side | What participants answer |
|---|---|
| **A** | How much they would expect to be paid for each of the 3 situations. |
| **B** | How much they would pay to **avoid a 90% chance** of each situation, and to avoid a 90% chance of losing each Side A average in cash (6 questions, random order). |
| **C** | The same 6 questions with a **10% chance**. |

Situations: washing the dishes of a 20-person four-course meal, a brief but painful electric shock as part of an experiment, and spending the weekend painting someone's 3-bedroom apartment.

The cash amounts in Sides B and C are the **live Side A averages**, rounded to whole dollars. Until Side A has any responses, they fall back to $50 / $20 / $200 (set in `DEFAULT_VALUES` in `server.js`). Each B/C response stores the exact dollar amounts that participant saw, so later changes to the averages don't distort earlier answers. Have Side A go first.

The **results page** (`/results.html`) updates every 5 seconds and has:
- response counts per side
- a "Situation vs. its cash value" bar chart: at 10% (Side C) and 90% (Side B), what people would pay to avoid each situation compared with avoiding the loss of its Side A cash value, with ±1 standard-error bars (all three situations averaged, or one at a time)
- mean/median and dollars/"% of Side A value" toggles
- a summary table and a CSV download

## Run locally

```bash
npm start
```

Then open http://localhost:3000. Requires Node 18 or newer.

## Deploy

Any host that runs Node works (Render, Railway, Fly.io, a VM). Start command: `node server.js`. The server listens on `$PORT`.

Environment variables:
- `ADMIN_KEY`: a password for the "Reset all responses" button on the results page. With no key set, reset is disabled.
- `DATA_FILE`: where responses are saved (default `data/responses.json`). If that location can't be written, the server saves to the system temp folder instead and logs a warning. On hosts with temporary disks (for example Render's free tier), responses are lost on redeploy or restart, so point this at a persistent disk or download the CSV after the session.

## Customizing

- Titles and images for the situations: `public/common.js` (images are in `public/images/`; replace the SVGs with photos if you like).
- Question wording: `public/survey.html`.
