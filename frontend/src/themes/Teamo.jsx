import { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Whistle, X, Database, Dices, BarChart3, LayoutGrid, Server, Shuffle, Play, ArrowRight } from "lucide-react"
import { W, H, slots, lastName, verdict, coachSections, COACH_TITLES, Rich, FORMATIONS, CLUB_COLORS, Crest, expectedGoals, poisson } from "../useMatch"
import "./teamo.css"

// Teamo look: cream + orange mesh glow, dashed grids, mono labels, square black buttons, two-pane modal.

function BallMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10" fill="#0b0a08" />
      <path d="M12 7l3.8 2.8-1.5 4.4H9.7L8.2 9.8z" fill="#fffefb" />
    </svg>
  )
}

function Btn({ icon, children, onClick, disabled, kind = "solid" }) {
  return (
    <button className={`t-btn ${kind}`} onClick={onClick} disabled={disabled}>
      {icon && <span className="t-btn-ic">{icon}</span>}
      <span className="t-btn-tx">{children}</span>
    </button>
  )
}

function DashPitch({ m }) {
  const { home, away, homeFormation, awayFormation } = m.setup
  const side = (team, formation, isAway) => team && slots(formation, isAway).map((s, i) => (
    <motion.g key={`${team.id}-${i}`} initial={{ opacity: 0, x: s.x, y: s.y + 14 }} animate={{ opacity: 1, x: s.x, y: s.y }}
      transition={{ duration: 0.35, delay: i * 0.03, ease: [0.2, 0.8, 0.2, 1] }}>
      <foreignObject x="-52" y="-15" width="104" height="30">
        <div className={`t-chip ${isAway ? "away" : ""}`}>
          <Crest team={team} size={13} />
          {lastName(m.players[team.id]?.[i]) ?? s.role}
        </div>
      </foreignObject>
    </motion.g>
  ))
  return (
    <svg className="t-pitch" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      <g className="t-lines">
        <rect x="20" y="20" width={W - 40} height={H - 40} />
        <line x1={W / 2} y1="20" x2={W / 2} y2={H - 20} />
        <circle cx={W / 2} cy={H / 2} r="86" />
        <rect x="20" y={H / 2 - 165} width="140" height="330" />
        <rect x="20" y={H / 2 - 75} width="50" height="150" />
        <rect x={W - 160} y={H / 2 - 165} width="140" height="330" />
        <rect x={W - 70} y={H / 2 - 75} width="50" height="150" />
      </g>
      <defs>
        <radialGradient id="t-node-g" cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#ffd9c7" />
        </radialGradient>
      </defs>
      <circle cx={W / 2} cy={H / 2} r="30" fill="url(#t-node-g)" stroke="#fff" strokeWidth="1.5" />
      <g transform={`translate(${W / 2 - 11} ${H / 2 - 11})`}><BallMark /></g>
      {side(home, homeFormation, false)}
      {side(away, awayFormation, true)}
    </svg>
  )
}

function Setup({ m, onClose, onRun, canClose, onHow }) {
  const { teams, setup, set } = m
  const [step, setStep] = useState(0)
  const steps = [
    { label: "Home club", q: "Who's playing at home?", key: "home", kind: "team", other: setup.away },
    { label: "Away club", q: "Who's the visiting side?", key: "away", kind: "team", other: setup.home },
    { label: "Home shape", q: `Pick a shape for ${setup.home?.name ?? "home"}`, key: "homeFormation", kind: "form" },
    { label: "Away shape", q: `Pick a shape for ${setup.away?.name ?? "away"}`, key: "awayFormation", kind: "form" },
  ]
  const s = steps[step]
  const val = setup[s.key]
  const last = step === steps.length - 1
  const show = v => (v?.name ?? v ?? "Not set")

  return (
    <motion.div className="t-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="t-modal" role="dialog" aria-modal="true" aria-label="Match setup"
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
        <div className="t-modal-h">
          <span>Match setup</span>
          <span className="t-setup-acts">
            <button className="t-link" onClick={onHow}>How it works</button>
            {canClose && <button onClick={onClose} aria-label="Close">✕</button>}
          </span>
        </div>
        <div className="t-modal-b">
          <div className="t-pane">
            <p className="t-mono t-muted">Step {step + 1} of {steps.length}</p>
            <h2>{s.q}</h2>
            {s.kind === "team" && !teams.length && (
              <p className="t-mono t-muted">Server is booting up after a nap, clubs load in a few seconds...</p>
            )}
            <AnimatePresence mode="wait">
              <motion.div key={step} className={`t-grid ${s.kind}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                {s.kind === "team" ? teams.map(t => (
                  <button key={t.id} className={`t-cell ${val?.id === t.id ? "on" : ""}`} disabled={s.other?.id === t.id}
                    onClick={() => { set(s.key, t); setTimeout(() => setStep(st => Math.min(st + 1, steps.length - 1)), 150) }}>
                    <span className="t-cell-top"><span className="t-who"><Crest team={t} size={24} /><b>{t.name}</b></span></span>
                    <span className="t-mono t-muted">ATK {t.attack_rating.toFixed(1)} / DEF {t.defense_rating.toFixed(1)}</span>
                  </button>
                )) : FORMATIONS.map(f => (
                  <button key={f} className={`t-cell ${val === f ? "on" : ""}`}
                    onClick={() => { set(s.key, f); if (!last) setTimeout(() => setStep(step + 1), 150) }}>
                    <b className="t-big">{f}</b>
                    <span className="t-mono t-muted t-nowrap">DEF · MID · FWD</span>
                  </button>
                ))}
              </motion.div>
            </AnimatePresence>
            <div className="t-modal-f">
              <Btn kind="line" onClick={() => setStep(step - 1)} disabled={step === 0}>Back</Btn>
              {last
                ? <Btn icon={<Play size={16} />} onClick={onRun} disabled={!setup.home || !setup.away}>Run 10,000 sims</Btn>
                : <Btn icon={<ArrowRight size={18} />} onClick={() => setStep(step + 1)} disabled={!val}>Next</Btn>}
            </div>
          </div>
          <nav className="t-rail">
            {steps.map((x, i) => (
              <button key={x.key} className={i === step ? "on" : ""} onClick={() => setStep(i)}>
                <span className="t-mono t-muted">{x.label}</span>
                <span className="t-rail-v">{setup[x.key]?.name && <Crest team={setup[x.key]} size={16} />}{show(setup[x.key])}</span>
              </button>
            ))}
          </nav>
        </div>
      </motion.div>
    </motion.div>
  )
}

function CoachMark({ size = 18 }) {
  return <span className="t-coach-mark"><Whistle size={size} strokeWidth={2} /></span>
}

function CoachSections({ m, numbered, only }) {
  const sections = coachSections(m.insight).slice(0, only ?? 99)
  return sections.map((s, i) => (
    <motion.section key={i} className={numbered ? "t-cs-row" : "t-cs"}
      initial={numbered ? { opacity: 0, y: -10 } : false} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.12 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}>
      <p className="t-mono t-cs-k">{numbered && <span>{String(i + 1).padStart(2, "0")}</span>}{COACH_TITLES[i] ?? "Note"}</p>
      <p className="t-cs-v"><Rich text={s} />{m.coachLoading && i === sections.length - 1 && <i className="t-caret" />}</p>
    </motion.section>
  ))
}

function CoachModal({ m, onClose, onHow }) {
  const { home, away } = m.setup
  const r = m.result
  return (
    <motion.div className="t-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="t-modal t-coach-modal t-cm-dark" role="dialog" aria-modal="true" aria-label="AI coach full preview"
        onClick={e => e.stopPropagation()} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
        <div className="t-cm-head">
          <CoachMark size={20} />
          <div>
            <p className="t-cm-title">AI coach · full preview</p>
            <p className="t-mono t-muted">{home.name} vs {away.name} · Gemini</p>
          </div>
          <span className="t-cm-acts">
            <button className="t-link" onClick={onHow}>How it works</button>
            <button className="t-cm-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </span>
        </div>
        {r && (
          <div className="t-cm-odds">
            {[[home, "Home win", r.home_win_pct], [null, "Draw", r.draw_pct], [away, "Away win", r.away_win_pct]].map(([t, k, v]) => (
              <div key={k}>
                <span className="t-mono t-muted">{k}</span>
                <b>{t && <Crest team={t} size={18} />}{v.toFixed(1)}%</b>
              </div>
            ))}
          </div>
        )}
        <div className="t-cm-body">
          {m.coachError && <p className="t-muted">The coach is offline right now. The odds are still the real simulation.</p>}
          {m.coachLoading && !m.insight && <div className="t-shim"><i /><i /><i /></div>}
          <CoachSections m={m} numbered />
        </div>
      </motion.div>
    </motion.div>
  )
}

const STACK = [
  { icon: LayoutGrid, k: "Frontend", badge: "React 19", t: "Vite build, Framer Motion for the reel and modals, SVG pitch drawn from formation coordinates. Served from Vercel's CDN." },
  { icon: Server, k: "API", badge: "Flask", t: "One Flask app running as a Vercel Python function. Cold starts in about a second, then stays warm. No server to babysit." },
  { icon: Database, k: "Data", badge: "SQLite", t: "88 players and 8 clubs in a read-only SQLite file bundled with the function. Moved off AWS Postgres, so hosting costs $0." },
  { icon: Dices, k: "Compute", badge: "NumPy", t: "All 10,000 matches are drawn in one vectorised Poisson call instead of a Python loop, which is why a run takes milliseconds." },
  { icon: Whistle, k: "AI", badge: "Gemini", t: "The coach endpoint streams Gemini's answer chunk by chunk over a plain HTTP response, so text appears while it's written." },
  { icon: BarChart3, k: "Ship", badge: "Git push", t: "Every push to main builds the frontend and the Python function together and goes live on Vercel automatically." },
]

const FLOW = ["Ratings", "Monte Carlo", "Odds", "AI coach"]

// Worked example: real numbers for one fixture, computed exactly from the Poisson model.
const EX = { home: { name: "Arsenal", short_name: "ARS", atk: 2.1, def: 1.8 }, away: { name: "Manchester City", short_name: "MCI", atk: 2.3, def: 1.9 } }
const pmf = (l, k) => { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p }
const XH = EX.home.atk / EX.away.def * 1.1, XA = EX.away.atk / EX.home.def
const ODDS = (() => {
  let h = 0, d = 0, a = 0
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
    const p = pmf(XH, i) * pmf(XA, j)
    if (i > j) h += p; else if (i === j) d += p; else a += p
  }
  return [h, d, a].map(x => x * 100)
})()
const STEPS = ["Ratings", "Expected goals", "Monte Carlo", "Odds"]

function Walkthrough() {
  const [step, setStep] = useState(0)
  const [auto, setAuto] = useState(true)
  useEffect(() => {
    if (!auto) return
    const t = setTimeout(() => setStep(s => (s + 1) % STEPS.length), 3200)
    return () => clearTimeout(t)
  }, [step, auto])
  const go = i => { setAuto(false); setStep(i) }
  const { home, away } = EX

  return (
    <div className="t-walk">
      <nav className="t-walk-rail">
        {STEPS.map((x, i) => (
          <button key={x} className={i === step ? "on" : ""} onClick={() => go(i)}>
            <span className="t-mono">{String(i + 1).padStart(2, "0")}</span>{x}
            {i === step && auto && <motion.i key={step} className="t-walk-prog" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 3.2, ease: "linear" }} />}
          </button>
        ))}
      </nav>
      <div className="t-walk-stage">
        <AnimatePresence mode="wait">
          <motion.div key={step} className="t-walk-panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {step === 0 && <>
              <p className="t-walk-lead">Each club has two numbers: how hard it attacks, how well it defends.</p>
              <div className="t-walk-teams">
                {[home, away].map(t => (
                  <div key={t.short_name} className="t-walk-team">
                    <span className="t-who"><Crest team={t} size={26} /><b>{t.name}</b></span>
                    {[["ATK", t.atk], ["DEF", t.def]].map(([k, v]) => (
                      <div key={k} className="t-walk-bar"><span className="t-mono">{k}</span><i><motion.b initial={{ width: 0 }} animate={{ width: `${v / 2.5 * 100}%` }} transition={{ duration: 0.7 }} /></i><span className="t-mono">{v.toFixed(1)}</span></div>
                    ))}
                  </div>
                ))}
              </div>
            </>}
            {step === 1 && <>
              <p className="t-walk-lead">Attack meets the other side's defence. Home gets a 10% edge.</p>
              <div className="t-walk-eq">
                <code><b>{home.short_name}</b> xG = {home.atk} ÷ {away.def} × 1.1 = <em>{XH.toFixed(2)}</em></code>
                <code><b>{away.short_name}</b> xG = {away.atk} ÷ {home.def} = <em>{XA.toFixed(2)}</em></code>
              </div>
            </>}
            {step === 2 && <>
              <p className="t-walk-lead">Goals are random. Poisson says how often each scoreline shows up across 10,000 replays.</p>
              <div className="t-walk-hist">
                {[0, 1, 2, 3, 4, 5].map(g => (
                  <div key={g} className="t-walk-col">
                    <div className="t-walk-pair">
                      <motion.i className="h" initial={{ height: 0 }} animate={{ height: `${pmf(XH, g) * 260}%` }} transition={{ duration: 0.6, delay: g * 0.05 }} />
                      <motion.i className="a" initial={{ height: 0 }} animate={{ height: `${pmf(XA, g) * 260}%` }} transition={{ duration: 0.6, delay: g * 0.05 + 0.03 }} />
                    </div>
                    <span className="t-mono">{g}{g === 5 ? "+" : ""}</span>
                  </div>
                ))}
              </div>
              <p className="t-mono t-walk-legend"><i className="h" /> {home.short_name} goals <i className="a" /> {away.short_name} goals</p>
            </>}
            {step === 3 && <>
              <p className="t-walk-lead">Count the replays. That is the whole trick.</p>
              <div className="t-walk-odds">
                {[[home.short_name + " win", ODDS[0]], ["Draw", ODDS[1]], [away.short_name + " win", ODDS[2]]].map(([k, v]) => (
                  <div key={k}><b>{v.toFixed(1)}%</b><span className="t-mono">{k}</span></div>
                ))}
              </div>
              <p className="t-walk-note">Then Gemini reads these odds and both formations and writes the tactical preview.</p>
            </>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function HowModal({ onClose, home = EX.home, away = EX.away }) {
  const [view, setView] = useState("example")
  return (
    <motion.div className="t-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="t-modal t-how" role="dialog" aria-modal="true" aria-label="How it works"
        onClick={e => e.stopPropagation()} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
        <button className="t-cm-x t-how-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <div className="t-how-tabs" role="tablist">
          {[["example", "Worked example"], ["stack", "Under the hood"]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={view === k} className={view === k ? "on" : ""} onClick={() => setView(k)}>{l}</button>
          ))}
        </div>
        {view === "example" ? <Walkthrough /> : <div className="t-how-dark">
        <div className="t-how-hero">
          {home && away && (
            <div className="t-how-vs">
              <span className="t-who"><Crest team={home} size={30} /><b>{home.name}</b></span>
              <em className="t-mono">vs</em>
              <span className="t-who"><b>{away.name}</b><Crest team={away} size={30} /></span>
            </div>
          )}
          <h2>What happens when you press <span className="t-grad">Run</span></h2>
          <div className="t-req">
            {[["Browser", "React"], ["POST /api/simulate", "Flask on Vercel"], ["SQLite", "ratings"], ["NumPy", "10,000 draws"], ["JSON", "~50 ms"]].map(([k, v], i, arr) => (
              <motion.div key={k} className="t-flow-step" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.1 }}>
                <span className="t-req-node"><b>{k}</b><em className="t-mono">{v}</em></span>
                {i < arr.length - 1 && <ArrowRight size={14} className="t-flow-arrow" />}
              </motion.div>
            ))}
          </div>
          <div className="t-req t-req-2">
            {[["POST /api/coach/stream", "Flask"], ["Gemini", "streamed"], ["Coach panel", "token by token"]].map(([k, v], i, arr) => (
              <motion.div key={k} className="t-flow-step" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + i * 0.1 }}>
                <span className="t-req-node alt"><b>{k}</b><em className="t-mono">{v}</em></span>
                {i < arr.length - 1 && <ArrowRight size={14} className="t-flow-arrow" />}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="t-how-grid">
          {STACK.map(({ icon: I, k, t, badge }, i) => (
            <motion.div key={k} className="t-how-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + i * 0.05 }}>
              <div className="t-how-top">
                <span className="t-how-ic"><I size={18} /></span>
                <em className="t-badge">{badge}</em>
              </div>
              <p className="t-mono t-muted">{String(i + 1).padStart(2, "0")} · {k}</p>
              <p className="t-how-t">{t}</p>
            </motion.div>
          ))}
        </div>
        </div>}
        <div className="t-how-foot t-mono t-muted">Ratings are illustrative. Not betting advice.</div>
      </motion.div>
    </motion.div>
  )
}

const REEL_MS = 2600

function SimReel({ home, away }) {
  const [state, setState] = useState({ n: 0, h: 0, d: 0, a: 0, feed: [] })
  const acc = useRef({ n: 0, h: 0, d: 0, a: 0, feed: [], last: 0 })
  useEffect(() => {
    const [lh, la] = expectedGoals(home, away)
    const start = performance.now()
    let raf
    const tick = now => {
      const t = Math.min((now - start) / REEL_MS, 1)
      const target = Math.round(10000 * (1 - Math.pow(1 - t, 3)))
      const s = acc.current
      while (s.n < target) {
        const hg = poisson(lh), ag = poisson(la)
        s.n++
        if (hg > ag) s.h++; else if (hg === ag) s.d++; else s.a++
        // ponytail: one feed row per ~80ms so rows are readable; tallies still count every match
        if (now - s.last > 80) { s.last = now; s.feed = [{ id: s.n, hg, ag }, ...s.feed].slice(0, 7) }
      }
      setState({ ...s })
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [home, away])

  const pct = x => (state.n ? (x / state.n) * 100 : 0)
  return (
    <motion.div className="t-reel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="t-reel-card">
        <p className="t-mono t-muted">Monte Carlo · Poisson goals</p>
        <div className="t-reel-count"><b>{state.n.toLocaleString()}</b><span className="t-muted"> / 10,000 matches</span></div>
        <div className="t-reel-feed">
          <AnimatePresence initial={false}>
            {state.feed.map(f => (
              <motion.div key={f.id} className="t-reel-row" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                <span className="t-mono t-muted">#{f.id.toLocaleString()}</span>
                <span className="t-who"><Crest team={home} size={16} /> {home.short_name}</span>
                <b className={f.hg > f.ag ? "w" : f.hg === f.ag ? "dr" : "l"}>{f.hg} – {f.ag}</b>
                <span className="t-who">{away.short_name} <Crest team={away} size={16} /></span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div className="t-reel-tally">
          {[[home.short_name, state.h, CLUB_COLORS[home.short_name]], ["Draw", state.d, "#8b8680"], [away.short_name, state.a, CLUB_COLORS[away.short_name]]].map(([k, v, c]) => (
            <div key={k}>
              <span className="t-mono t-muted">{k}</span>
              <div className="t-reel-bar"><i style={{ width: `${pct(v)}%`, background: c }} /></div>
              <span className="t-mono">{pct(v).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

function CoachDock({ m, openFull }) {
  const first = coachSections(m.insight)[0]
  return (
    <motion.aside className="t-dock" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
      <div className="t-dock-h">
        <span className="t-dock-title"><CoachMark /> AI coach</span>
        <span className="t-mono t-muted">{m.coachLoading ? "writing…" : "Gemini"}</span>
      </div>
      <div className="t-dock-b">
        {m.coachLoading && !m.insight && <><p className="t-muted">Reading 10,000 matches and both lineups…</p><div className="t-shim"><i /><i /><i /></div></>}
        {m.coachError && <p className="t-muted">The coach is offline right now. The odds are still the real simulation.</p>}
        <CoachSections m={m} only={1} />
      </div>
      {first && <button className="t-dock-f" onClick={openFull}>Open full preview <span>→</span></button>}
    </motion.aside>
  )
}

function Results({ m }) {
  const { home, away } = m.setup
  const r = m.result
  const fav = Math.max(r.home_win_pct, r.draw_pct, r.away_win_pct)
  const cells = [
    ["Home win", home.name, r.home_win_pct, `xG ${r.home_expected_goals.toFixed(2)}`, home],
    ["Draw", "Either side", r.draw_pct, "90 minutes"],
    ["Away win", away.name, r.away_win_pct, `xG ${r.away_expected_goals.toFixed(2)}`, away],
  ]
  return (
    <motion.section className="t-results" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <div className="t-res-grid">
        {cells.map(([label, who, pct, sub, team]) => (
          <div key={label} className="t-res-cell">
            <span className="t-cell-top"><span className="t-who">{team && <Crest team={team} size={22} />}<b>{who}</b></span>{pct === fav && <em className="t-badge">likeliest</em>}</span>
            <span className="t-mono t-muted">{label}</span>
            <strong>{pct.toFixed(1)}%</strong>
            <span className="t-mono t-muted">{sub}</span>
          </div>
        ))}
      </div>
    </motion.section>
  )
}

export default function Teamo({ m }) {
  const [setupOpen, setSetupOpen] = useState(!m.result)
  const [coachOpen, setCoachOpen] = useState(false)
  const [played, setPlayed] = useState(!!m.result)
  const [howOpen, setHowOpen] = useState(false)
  const { home, away } = m.setup

  const [reeling, setReeling] = useState(false)
  const run = () => {
    setSetupOpen(false); setPlayed(true); setReeling(true)
    setTimeout(() => setReeling(false), REEL_MS + 400)
    m.simulate()
  }
  const showResult = played && m.result && !reeling

  return (
    <div className="t-root">
      <div className="t-glow" aria-hidden />
      <header className="t-top">
        <span className="t-brand"><BallMark /> PitchPulse</span>
        <div className="t-right">
          <button className="t-btn line sm" onClick={() => setHowOpen(true)}><span className="t-btn-tx">How it works</span></button>
          <a className="t-btn solid sm" href="https://github.com/JohnSang16/PitchPulse-AI" target="_blank" rel="noreferrer"><span className="t-btn-tx">GitHub</span></a>
        </div>
      </header>

      <div className={`t-hero ${played ? "compact" : ""}`}>
        <span className="t-pill"><i /> Premier League · Monte Carlo · Gemini</span>
        <h1>{home && away ? <><Crest team={home} size={34} /> {home.name} <span className="t-grad">vs</span> {away.name} <Crest team={away} size={34} /></> : <>The match simulator for <span className="t-grad">football nerds</span></>}</h1>
        <div className="t-hero-actions">
          <Btn icon={<Shuffle size={18} />} onClick={() => setSetupOpen(true)}>{played ? "New matchup" : "Set up a match"}</Btn>
          
        </div>
      </div>

      <div className={`t-body ${showResult ? "docked" : ""}`}>
        <main className="t-field">
          <DashPitch m={m} />
          <AnimatePresence>{reeling && home && away && <SimReel key="reel" home={home} away={away} />}</AnimatePresence>
        </main>
        {showResult && <CoachDock m={m} openFull={() => setCoachOpen(true)} />}
      </div>

      {showResult && <Results m={m} />}
      {m.error && <p className="t-err">{m.error}</p>}

      <AnimatePresence>
        {setupOpen && <Setup m={m} onHow={() => setHowOpen(true)} onRun={run} onClose={() => setSetupOpen(false)} canClose={played} />}
        {coachOpen && <CoachModal m={m} onClose={() => setCoachOpen(false)} onHow={() => { setCoachOpen(false); setHowOpen(true) }} />}
        {howOpen && <HowModal key="how" home={m.setup.home || undefined} away={m.setup.away || undefined} onClose={() => setHowOpen(false)} />}
      </AnimatePresence>
    </div>
  )
}
