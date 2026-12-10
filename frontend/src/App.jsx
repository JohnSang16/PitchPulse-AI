import { useEffect, useState } from "react"
import { Analytics } from "@vercel/analytics/react"
import { motion, AnimatePresence } from "framer-motion"
import client from "./api/client"
import { formations } from "./components/pitch/formations"

const CLUB_COLORS = {
  ARS: "#e11d2a", MCI: "#5aa9df", LIV: "#c8102e", MUN: "#da291c",
  CHE: "#1f4fa3", TOT: "#1c2554", NEW: "#3a3a3a", AVL: "#7a1f45",
}
const FORMATIONS = Object.keys(formations)
const THEMES = ["godela", "teamo"]

const initialTheme = () => {
  const t = new URLSearchParams(location.search).get("theme")
  return THEMES.includes(t) ? t : "godela"
}

// ── Pitch ────────────────────────────────────────────────────────────────────
const W = 1050, H = 680

function Lineup({ team, players, formation, isAway }) {
  const color = CLUB_COLORS[team.short_name]
  return formations[formation].map((slot, i) => {
    // formations.js is drawn on a 450x440 half; scale it onto our half-pitch
    const hx = 40 + slot.x * 1.05
    const x = isAway ? W - hx : hx
    const y = 40 + (slot.y / 440) * (H - 80)
    const name = players[i]?.name?.split(" ").pop() ?? slot.name
    return (
      <motion.g
        key={`${team.id}-${i}`}
        initial={{ opacity: 0, x: isAway ? W + 40 : -40, y }}
        animate={{ opacity: 1, x, y }}
        transition={{ type: "spring", stiffness: 110, damping: 18, delay: i * 0.03 }}
      >
        <circle r="15" fill={isAway ? "var(--away-fill)" : color} stroke={color} strokeWidth="3" />
        <text y="36" textAnchor="middle" className="pname">{name}</text>
      </motion.g>
    )
  })
}

function Pitch({ home, away, players, homeFormation, awayFormation }) {
  return (
    <svg className="pitch" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Pitch">
      <g className="lines">
        <rect x="20" y="20" width={W - 40} height={H - 40} rx="6" />
        <line x1={W / 2} y1="20" x2={W / 2} y2={H - 20} />
        <circle cx={W / 2} cy={H / 2} r="78" />
        <circle cx={W / 2} cy={H / 2} r="3" className="spot" />
        <rect x="20" y={H / 2 - 165} width="140" height="330" />
        <rect x="20" y={H / 2 - 75} width="50" height="150" />
        <rect x={W - 160} y={H / 2 - 165} width="140" height="330" />
        <rect x={W - 70} y={H / 2 - 75} width="50" height="150" />
      </g>
      {home && <Lineup team={home} players={players[home.id] ?? []} formation={homeFormation} />}
      {away && <Lineup team={away} players={players[away.id] ?? []} formation={awayFormation} isAway />}
    </svg>
  )
}

// ── Setup wizard ─────────────────────────────────────────────────────────────
function Crest({ team, size = 28 }) {
  return (
    <span className="crest" style={{ width: size, height: size, background: CLUB_COLORS[team.short_name], fontSize: size * 0.32 }}>
      {team.short_name}
    </span>
  )
}

function Wizard({ teams, state, set, onDone, onClose, canClose }) {
  const [step, setStep] = useState(0)
  const steps = [
    { q: "Who's playing at home?", kind: "team", key: "home", other: state.away },
    { q: "And who's visiting?", kind: "team", key: "away", other: state.home },
    { q: `How does ${state.home?.name ?? "home"} line up?`, kind: "formation", key: "homeFormation" },
    { q: `And ${state.away?.name ?? "away"}?`, kind: "formation", key: "awayFormation" },
  ]
  const s = steps[step]
  const value = state[s.key]
  const last = step === steps.length - 1

  const choose = v => {
    set(s.key, v)
    if (!last) setTimeout(() => setStep(step + 1), 140)
  }

  return (
    <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-q"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="modal-top">
          <span className="mono">Step {step + 1} / {steps.length}</span>
          {canClose && <button className="icon" onClick={onClose} aria-label="Close">✕</button>}
        </div>
        <div className="progress"><i style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.16 }}>
            <h2 id="wizard-q">{s.q}</h2>
            {s.kind === "team" ? (
              <div className="options teams">
                {teams.map(t => (
                  <button key={t.id} className={`opt ${value?.id === t.id ? "on" : ""}`} disabled={s.other?.id === t.id} onClick={() => choose(t)}>
                    <Crest team={t} />
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="options forms">
                {FORMATIONS.map(f => (
                  <button key={f} className={`opt ${value === f ? "on" : ""}`} onClick={() => choose(f)}>
                    <span className="big">{f}</span>
                    <span className="mono sub">{f.split("-").join(" · ")}</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="modal-foot">
          <button className="ghost" onClick={() => setStep(step - 1)} disabled={step === 0}>Back</button>
          {last ? (
            <button className="primary" onClick={onDone} disabled={!state.home || !state.away}>Kick off · 10,000 sims</button>
          ) : (
            <button className="primary" onClick={() => setStep(step + 1)} disabled={!value}>Next</button>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── Result overlays ──────────────────────────────────────────────────────────
function verdict(home, away, r) {
  const gap = Math.abs(r.home_win_pct - r.away_win_pct)
  if (r.draw_pct >= Math.max(r.home_win_pct, r.away_win_pct)) return "Too close to call. A draw is most likely."
  const fav = r.home_win_pct > r.away_win_pct ? home : away
  if (gap < 6) return `Coin flip, ${fav.name} by a hair.`
  if (gap < 20) return `${fav.name} are favourites.`
  return `${fav.name} should win comfortably.`
}

function Scoreboard({ home, away, r, loading }) {
  return (
    <motion.div className="panel score" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
      <div className="teams-row">
        <span><Crest team={home} size={24} /> {home.name}</span>
        <span className="mono muted">vs</span>
        <span>{away.name} <Crest team={away} size={24} /></span>
      </div>
      {loading || !r ? (
        <p className="mono muted center">Simulating 10,000 matches…</p>
      ) : (
        <>
          <div className="bar">
            {[[r.home_win_pct, CLUB_COLORS[home.short_name]], [r.draw_pct, "var(--draw)"], [r.away_win_pct, CLUB_COLORS[away.short_name]]].map(([p, c], i) => (
              <motion.i key={i} initial={{ flexGrow: 0 }} animate={{ flexGrow: p }} transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }} style={{ background: c }} />
            ))}
          </div>
          <div className="nums">
            <div><b>{r.home_win_pct.toFixed(1)}%</b><span className="mono">home</span></div>
            <div className="center"><b>{r.draw_pct.toFixed(1)}%</b><span className="mono">draw</span></div>
            <div className="right"><b>{r.away_win_pct.toFixed(1)}%</b><span className="mono">away</span></div>
          </div>
          <div className="foot">
            <span>{verdict(home, away, r)}</span>
            <span className="mono muted">xG {r.home_expected_goals.toFixed(2)} – {r.away_expected_goals.toFixed(2)}</span>
          </div>
        </>
      )}
    </motion.div>
  )
}

const COACH_TITLES = ["Overview", "Key battle", "Home plan", "Away plan"]

function Coach({ insight, loading, error, open, setOpen }) {
  const sections = insight ? insight.split(/\n\n+/).map(s => s.trim()).filter(Boolean) : []
  return (
    <motion.aside className={`panel coach ${open ? "" : "shut"}`} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
      <button className="coach-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="mono">AI coach</span>
        <span className="mono muted">{open ? "hide" : "show"}</span>
      </button>
      {open && (
        <div className="coach-body">
          {loading && <div className="skeleton"><i /><i /><i style={{ width: "55%" }} /></div>}
          {error && <p className="muted">The coach is offline right now. The odds are still the real simulation.</p>}
          {sections.map((s, i) => (
            <section key={i}>
              <h4 className="mono">{COACH_TITLES[i] ?? `Note ${i + 1}`}</h4>
              <p>{s.replace(/^\*{0,2}\d+[.)]\*{0,2}\s*/, "").split(/(\*\*.*?\*\*)/g).map((part, j) =>
                part.startsWith("**") ? <b key={j}>{part.slice(2, -2)}</b> : part
              )}</p>
            </section>
          ))}
        </div>
      )}
    </motion.aside>
  )
}

// ── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [theme, setTheme] = useState(initialTheme)
  const [teams, setTeams] = useState([])
  const [players, setPlayers] = useState({})
  const [setup, setSetup] = useState({ home: null, away: null, homeFormation: "4-3-3", awayFormation: "4-4-2" })
  const [wizardOpen, setWizardOpen] = useState(true)
  const [played, setPlayed] = useState(false)
  const [result, setResult] = useState(null)
  const [simLoading, setSimLoading] = useState(false)
  const [insight, setInsight] = useState(null)
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState(false)
  const [coachOpen, setCoachOpen] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => {
    client.get("/teams").then(r => setTeams(r.data)).catch(() => setError("Couldn't load teams. Refresh to try again."))
  }, [])

  const set = (key, v) => {
    setSetup(s => ({ ...s, [key]: v }))
    if ((key === "home" || key === "away") && !players[v.id]) {
      client.get(`/teams/${v.id}/players`).then(r => setPlayers(p => ({ ...p, [v.id]: r.data.players })))
    }
  }

  const kickOff = async () => {
    const { home, away, homeFormation, awayFormation } = setup
    const body = { home_team_id: home.id, away_team_id: away.id, home_formation: homeFormation, away_formation: awayFormation }
    setWizardOpen(false); setPlayed(true)
    setResult(null); setInsight(null); setCoachError(false); setError(null); setSimLoading(true)
    try {
      setResult((await client.post("/simulate", body)).data)
    } catch {
      setError("Simulation failed. Try again.")
      return
    } finally {
      setSimLoading(false)
    }
    setCoachLoading(true)
    try {
      setInsight((await client.post("/coach", body)).data.insight)
    } catch {
      setCoachError(true)
    } finally {
      setCoachLoading(false)
    }
  }

  return (
    <div className={`stage ${played ? "played" : ""}`}>
      <Pitch home={setup.home} away={setup.away} players={players} homeFormation={setup.homeFormation} awayFormation={setup.awayFormation} />

      <header className="bar-top">
        <span className="brand"><i className="pulse" /> PitchPulse</span>
        <div className="actions">
          <div className="seg" role="group" aria-label="Theme">
            {THEMES.map(t => <button key={t} className={theme === t ? "on" : ""} onClick={() => setTheme(t)}>{t}</button>)}
          </div>
          {played && <button className="primary sm" onClick={() => setWizardOpen(true)}>New match</button>}
          <a className="ghost sm" href="https://github.com/JohnSang16/PitchPulse-AI" target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </header>

      <AnimatePresence>
        {played && setup.home && setup.away && (
          <Scoreboard key="score" home={setup.home} away={setup.away} r={result} loading={simLoading} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {played && (insight || coachLoading || coachError) && (
          <Coach key="coach" insight={insight} loading={coachLoading} error={coachError} open={coachOpen} setOpen={setCoachOpen} />
        )}
      </AnimatePresence>

      {error && <p className="toast">{error}</p>}

      <AnimatePresence>
        {wizardOpen && (
          <Wizard teams={teams} state={setup} set={set} onDone={kickOff} onClose={() => setWizardOpen(false)} canClose={played} />
        )}
      </AnimatePresence>

      <Analytics />
    </div>
  )
}
