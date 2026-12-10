import { useEffect, useState } from "react"
import { Analytics } from "@vercel/analytics/react"
import { motion, AnimatePresence } from "framer-motion"
import client from "./api/client"
import { formations } from "./components/pitch/formations"

const CLUB_COLORS = {
  ARS: "#e11d2a", MCI: "#5aa9df", LIV: "#c8102e", MUN: "#da291c",
  CHE: "#1f4fa3", TOT: "#1c2554", NEW: "#2b2b2b", AVL: "#7a1f45",
}
const FORMATIONS = Object.keys(formations)

function Crest({ team, size = 36 }) {
  const color = CLUB_COLORS[team.short_name] ?? "#64748b"
  return (
    <span className="crest" style={{ width: size, height: size, background: color, fontSize: size * 0.3 }}>
      {team.short_name}
    </span>
  )
}

function TeamPicker({ side, teams, selectedId, disabledId, onPick, formation, onFormation }) {
  return (
    <div className="picker">
      <p className="label">{side}</p>
      <div className="team-grid">
        {teams.map(t => (
          <button
            key={t.id}
            className={`team ${selectedId === t.id ? "on" : ""}`}
            disabled={disabledId === t.id}
            onClick={() => onPick(t)}
            aria-pressed={selectedId === t.id}
          >
            <Crest team={t} size={30} />
            <span>{t.name}</span>
          </button>
        ))}
      </div>
      <div className="seg" role="group" aria-label={`${side} formation`}>
        {FORMATIONS.map(f => (
          <button key={f} className={formation === f ? "on" : ""} onClick={() => onFormation(f)}>{f}</button>
        ))}
      </div>
    </div>
  )
}

function Verdict({ home, away, r }) {
  const max = Math.max(r.home_win_pct, r.draw_pct, r.away_win_pct)
  const gap = Math.abs(r.home_win_pct - r.away_win_pct)
  if (max === r.draw_pct) return <>Too close to call. A draw is the single most likely result.</>
  const fav = r.home_win_pct > r.away_win_pct ? home : away
  if (gap < 6) return <>Coin flip, but <b>{fav.name}</b> edge it.</>
  if (gap < 20) return <><b>{fav.name}</b> are favourites.</>
  return <><b>{fav.name}</b> should win this comfortably.</>
}

function Odds({ home, away, r }) {
  const parts = [
    { key: "home", pct: r.home_win_pct, label: home.short_name, color: CLUB_COLORS[home.short_name] },
    { key: "draw", pct: r.draw_pct, label: "Draw", color: "#cbd5e1" },
    { key: "away", pct: r.away_win_pct, label: away.short_name, color: CLUB_COLORS[away.short_name] },
  ]
  return (
    <div className="card">
      <p className="verdict"><Verdict home={home} away={away} r={r} /></p>
      <div className="bar">
        {parts.map(p => (
          <motion.div
            key={p.key}
            initial={{ width: 0 }}
            animate={{ width: `${p.pct}%` }}
            transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
            style={{ background: p.color }}
          />
        ))}
      </div>
      <div className="odds">
        {parts.map(p => (
          <div key={p.key} className={p.key}>
            <strong>{p.pct.toFixed(1)}%</strong>
            <span>{p.key === "draw" ? "draw" : `${p.label} win`}</span>
          </div>
        ))}
      </div>
      <div className="xg">
        <span>Expected goals</span>
        <b>{home.short_name} {r.home_expected_goals.toFixed(2)}</b>
        <span className="dot">·</span>
        <b>{away.short_name} {r.away_expected_goals.toFixed(2)}</b>
      </div>
    </div>
  )
}

function Pitch({ home, away, homePlayers, awayPlayers, homeFormation, awayFormation }) {
  const W = 900, H = 440
  const side = (players, formation, team, isAway) =>
    formations[formation].map((slot, i) => {
      const sx = 30 + slot.x * 0.95 // keep each side in its own half
      const x = isAway ? W - sx : sx
      const name = players[i]?.name?.split(" ").pop() ?? slot.name
      const color = CLUB_COLORS[team.short_name]
      return (
        <motion.g
          key={`${team.id}-${i}`}
          initial={false}
          animate={{ x, y: slot.y }}
          transition={{ type: "spring", stiffness: 140, damping: 20 }}
        >
          <circle r="13" fill={isAway ? "#fff" : color} stroke={color} strokeWidth="3" />
          <text y="30" textAnchor="middle" className="pname">{name}</text>
        </motion.g>
      )
    })

  return (
    <div className="card pitch-card">
      <div className="pitch-head">
        <span><Crest team={home} size={22} /> {home.name} <em>{homeFormation}</em></span>
        <span><em>{awayFormation}</em> {away.name} <Crest team={away} size={22} /></span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="pitch" role="img" aria-label="Starting lineups">
        <rect width={W} height={H} rx="14" className="grass" />
        {Array.from({ length: 9 }, (_, i) => i % 2 === 0 && (
          <rect key={i} x={i * 100} width="100" height={H} className="stripe" />
        ))}
        <g className="lines">
          <rect x="20" y="20" width={W - 40} height={H - 40} rx="4" />
          <line x1={W / 2} y1="20" x2={W / 2} y2={H - 20} />
          <circle cx={W / 2} cy={H / 2} r="56" />
          <rect x="20" y={H / 2 - 100} width="110" height="200" />
          <rect x={W - 130} y={H / 2 - 100} width="110" height="200" />
        </g>
        {side(homePlayers, homeFormation, home, false)}
        {side(awayPlayers, awayFormation, away, true)}
      </svg>
    </div>
  )
}

const COACH_TITLES = ["The big picture", "Key battle", "If I coached the home side", "If I coached the away side"]

function Coach({ insight, loading, error }) {
  const sections = insight ? insight.split(/\n\n+/).map(s => s.trim()).filter(Boolean) : []
  return (
    <div className="card coach">
      <p className="label">AI coach's read</p>
      {loading && (
        <div className="skeleton"><i /><i /><i style={{ width: "60%" }} /></div>
      )}
      {error && <p className="muted">The AI coach is taking a break right now. The odds above are still the real simulation.</p>}
      {sections.map((s, i) => (
        <section key={i}>
          <h4>{COACH_TITLES[i] ?? `Note ${i + 1}`}</h4>
          <p>{s.replace(/^\*{0,2}\d+[.)]\*{0,2}\s*/, "").split(/(\*\*.*?\*\*)/g).map((part, j) =>
            part.startsWith("**") ? <b key={j}>{part.slice(2, -2)}</b> : part
          )}</p>
        </section>
      ))}
    </div>
  )
}

export default function App() {
  const [teams, setTeams] = useState([])
  const [home, setHome] = useState(null)
  const [away, setAway] = useState(null)
  const [homeFormation, setHomeFormation] = useState("4-3-3")
  const [awayFormation, setAwayFormation] = useState("4-4-2")
  const [players, setPlayers] = useState({})
  const [result, setResult] = useState(null)
  const [simLoading, setSimLoading] = useState(false)
  const [insight, setInsight] = useState(null)
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    client.get("/teams").then(r => setTeams(r.data)).catch(() => setError("Couldn't load teams. Try refreshing."))
  }, [])

  const pick = setter => team => {
    setter(team)
    setResult(null); setInsight(null); setCoachError(false)
    if (!players[team.id]) {
      client.get(`/teams/${team.id}/players`).then(r => setPlayers(p => ({ ...p, [team.id]: r.data.players })))
    }
  }

  const swap = () => {
    setHome(away); setAway(home)
    setHomeFormation(awayFormation); setAwayFormation(homeFormation)
    setResult(null); setInsight(null)
  }

  const simulate = async () => {
    const body = { home_team_id: home.id, away_team_id: away.id, home_formation: homeFormation, away_formation: awayFormation }
    setSimLoading(true); setResult(null); setInsight(null); setCoachError(false); setError(null)
    try {
      setResult((await client.post("/simulate", body)).data)
    } catch {
      setError("The simulation failed. Give it another go.")
      setSimLoading(false)
      return
    }
    setSimLoading(false)
    setCoachLoading(true)
    try {
      setInsight((await client.post("/coach", body)).data.insight)
    } catch {
      setCoachError(true)
    } finally {
      setCoachLoading(false)
    }
  }

  const ready = home && away && home.id !== away.id

  return (
    <div className="page">
      <header className="top">
        <span className="brand"><span className="ball" /> PitchPulse</span>
        <nav>
          <a href="#how">How it works</a>
          <a href="https://github.com/JohnSang16/PitchPulse-AI" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
      </header>

      <section className="hero">
        <h1>Who wins? Let's play it <span className="hl">10,000 times.</span></h1>
        <p>Pick two Premier League clubs. PitchPulse simulates the match ten thousand times and an AI coach breaks down what decides it.</p>
      </section>

      <section className="card match">
        <TeamPicker side="Home" teams={teams} selectedId={home?.id} disabledId={away?.id} onPick={pick(setHome)}
          formation={homeFormation} onFormation={setHomeFormation} />
        <div className="vs">
          <span>vs</span>
          <button className="swap" onClick={swap} disabled={!home && !away} aria-label="Swap home and away">⇄</button>
        </div>
        <TeamPicker side="Away" teams={teams} selectedId={away?.id} disabledId={home?.id} onPick={pick(setAway)}
          formation={awayFormation} onFormation={setAwayFormation} />
      </section>

      <div className="cta-row">
        <button className="cta" disabled={!ready || simLoading} onClick={simulate}>
          {simLoading ? "Playing 10,000 matches…" : ready ? `Simulate ${home.short_name} vs ${away.short_name}` : "Pick both teams to start"}
        </button>
        {error && <p className="err">{error}</p>}
      </div>

      <AnimatePresence>
        {ready && (
          <motion.div className="results" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {result && <Odds home={home} away={away} r={result} />}
            <Pitch home={home} away={away} homePlayers={players[home.id] ?? []} awayPlayers={players[away.id] ?? []}
              homeFormation={homeFormation} awayFormation={awayFormation} />
            {(insight || coachLoading || coachError) && <Coach insight={insight} loading={coachLoading} error={coachError} />}
          </motion.div>
        )}
      </AnimatePresence>

      <section id="how" className="how">
        <h2>How it works</h2>
        <ol>
          <li><b>Ratings.</b> Every club and starting player has an attack and defence rating.</li>
          <li><b>Simulation.</b> Goals for each side are drawn from a Poisson distribution, ten thousand times, with NumPy.</li>
          <li><b>Odds.</b> Wins, draws and losses are counted up; average goals become expected goals.</li>
          <li><b>Coach.</b> Gemini reads the numbers and formations and writes a tactical preview.</li>
        </ol>
        <p className="muted">React, Flask and Gemini, running on Vercel. Ratings are illustrative, not betting advice.</p>
      </section>

      <footer>Built for fun by <a href="https://johnsang.site" target="_blank" rel="noreferrer">John Sang</a></footer>
      <Analytics />
    </div>
  )
}
