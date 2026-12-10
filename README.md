<div align="center">
  <img src="docs/logo.svg" width="88" alt="PitchPulse logo">
  <h1>PitchPulse</h1>
  <p><b>Pick two Premier League clubs. Watch 10,000 matches play out in under a second.</b></p>
  <p>A match predictor that shows its work: the odds, the math behind them, and a tactical read from an AI coach.</p>
  <p><a href="https://pitch-pulse-ai.vercel.app"><b>Try it live</b></a></p>

  ![React 19](https://img.shields.io/badge/react-19-61DAFB)
  ![Flask](https://img.shields.io/badge/flask-3.1-black)
  ![NumPy](https://img.shields.io/badge/numpy-monte%20carlo-013243)
  ![Gemini](https://img.shields.io/badge/ai-gemini-8E75B2)
  ![Vercel](https://img.shields.io/badge/hosted%20on-vercel-black)
</div>

<br>

![PitchPulse: Liverpool vs Chelsea on the pitch, with win odds below and the AI coach on the right](docs/pitch.jpg)

## Why PitchPulse

Most prediction sites give you one number and no reason. 62% to win. Why? They don't say.

PitchPulse treats a match like what it is: something random. It replays the game 10,000 times, counts how often each side wins, and then shows you exactly how it got there. A coach reads the result and tells you which battle decides it.

## What you get

- **A pitch you set up.** Choose home and away, pick a shape for each (4-4-2, 4-3-3 or 3-5-2), and the starting elevens drop into place.
- **10,000 simulations, on screen.** Press run and watch the replays count up with a live feed of scorelines before the final odds land.
- **Win, draw and loss odds with expected goals.** Plain numbers, with the likeliest result marked.
- **An AI coach that writes as you watch.** Gemini streams a four part preview: the overall picture, the key battle, and one plan for each side.
- **The math, explained.** "How it works" walks a real fixture through ratings, expected goals, the Poisson draws and the final count.
- **Your last match is still there.** Reload and the prediction comes back.

<table>
  <tr>
    <td width="50%"><img src="docs/coach.jpg" alt="AI coach full preview with odds and four tactical sections"><br><sub>The full coach preview, streamed from Gemini.</sub></td>
    <td width="50%"><img src="docs/worked-example.jpg" alt="Worked example: how often each side scores 0 to 5 goals across 10,000 replays"><br><sub>The worked example shows the Poisson model on a real fixture.</sub></td>
  </tr>
</table>

## How the prediction works

Every club has an attack rating and a defence rating. Expected goals come from one side's attack against the other side's defence, with a small home edge:

```
home xG = home attack / away defence x 1.1
away xG = away attack / home defence
```

Goals in football are rare and random, which is what a Poisson distribution models. NumPy draws 10,000 scorelines from those two numbers in a single vectorised call, and the odds are a count of how those replays ended. Strong attack against weak defence means more goals on average, but the randomness still lets underdogs win some of them.

## Under the hood

![Under the hood: the request flow from the browser to Flask, SQLite, NumPy and Gemini](docs/under-the-hood.jpg)

| Layer | What it uses |
|---|---|
| Frontend | React 19, Vite, Framer Motion, an SVG pitch drawn from formation coordinates |
| API | Flask, running as a Vercel Python function |
| Data | 8 clubs and 88 players in a read only SQLite file bundled with the function |
| Simulation | NumPy Poisson sampling, 10,000 matches per run |
| AI coach | Google Gemini, streamed to the browser chunk by chunk |
| Hosting | Vercel, deployed on every push to `main` |

It started on AWS (Elastic Beanstalk and Postgres). It now runs entirely on Vercel's free tier, with no server to keep alive.

## Run it locally

**Frontend only.** The dev server talks to the live API, so this is the fastest way to tinker:

```bash
cd frontend
npm install
npm run dev
```

**With your own backend:**

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
export GEMINI_API_KEY=your-key   # only needed for the AI coach
cd backend && ../.venv/bin/python run.py   # serves the API on :5001
```

The squad data lives in `backend/pitchpulse.db`. To rebuild it, run `python backend/build_db.py`.

## Project layout

```
api/index.py           Vercel entry point for the Flask app
backend/app/           routes, Monte Carlo engine, Gemini coach
backend/pitchpulse.db  bundled squad ratings
frontend/src/          React app
vercel.json            build, function bundling and the /api rewrite
```

<sub>Ratings are illustrative. Not betting advice.</sub>
