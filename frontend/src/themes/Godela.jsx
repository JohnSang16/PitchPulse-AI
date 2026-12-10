import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { W, H, slots, lastName, verdict, coachSections, COACH_TITLES, Rich, FORMATIONS } from "../useMatch"
import "./godela.css"

// Godela look: white page, black media frame, light inner card, gradient wireframe, prompt bar.

function StarMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <linearGradient id="gm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2bb3d8" /><stop offset=".5" stopColor="#b9d64b" /><stop offset="1" stopColor="#f2793a" />
        </linearGradient>
      </defs>
      <path d="M12 1 C13 9 15 11 23 12 C15 13 13 15 12 23 C11 15 9 13 1 12 C9 11 11 9 12 1 Z" fill="none" stroke="url(#gm)" strokeWidth="1.4" />
      <path d="M12 6 C12.5 10.5 13.5 11.5 18 12 C13.5 12.5 12.5 13.5 12 18 C11.5 13.5 10.5 12.5 6 12 C10.5 11.5 11.5 10.5 12 6 Z" fill="none" stroke="url(#gm)" strokeWidth="1" opacity=".7" />
    </svg>
  )
}

function WirePitch({ m }) {
  const { home, away, homeFormation, awayFormation } = m.setup
  const mesh = []
  for (let x = 20; x <= W - 20; x += 30) mesh.push(<line key={`x${x}`} x1={x} y1="20" x2={x} y2={H - 20} />)
  for (let y = 20; y <= H - 20; y += 30) mesh.push(<line key={`y${y}`} x1="20" y1={y} x2={W - 20} y2={y} />)

  const side = (team, formation, isAway) => team && slots(formation, isAway).map((s, i) => (
    <motion.g key={`${team.id}-${i}`} initial={{ opacity: 0, x: W / 2, y: H / 2 }} animate={{ opacity: 1, x: s.x, y: s.y }}
      transition={{ type: "spring", stiffness: 90, damping: 17, delay: i * 0.025 }}>
      <circle r="11" className={isAway ? "g-away" : "g-home"} />
      <text y="30" textAnchor="middle" className="g-name">{lastName(m.players[team.id]?.[i]) ?? s.role}</text>
    </motion.g>
  ))

  return (
    <svg className="g-pitch" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="gw" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
          <stop offset="0" stopColor="#2bb3d8" /><stop offset=".5" stopColor="#b9d64b" /><stop offset="1" stopColor="#f2793a" />
        </linearGradient>
      </defs>
      <g className="g-mesh">{mesh}</g>
      <g className="g-lines">
        <rect x="20" y="20" width={W - 40} height={H - 40} rx="4" />
        <line x1={W / 2} y1="20" x2={W / 2} y2={H - 20} />
        <circle cx={W / 2} cy={H / 2} r="80" />
        <rect x="20" y={H / 2 - 165} width="140" height="330" />
        <rect x="20" y={H / 2 - 75} width="50" height="150" />
        <rect x={W - 160} y={H / 2 - 165} width="140" height="330" />
        <rect x={W - 70} y={H / 2 - 75} width="50" height="150" />
      </g>
      {side(home, homeFormation, false)}
      {side(away, awayFormation, true)}
    </svg>
  )
}

function Odds({ m }) {
  const { home, away } = m.setup
  const r = m.result
  const [lead, rest] = verdict(home, away, r)
  return (
    <motion.div className="g-odds" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <p className="g-eyebrow">{home.name} vs {away.name}, played 10,000 times.</p>
      <h2>{lead} <span>{rest}</span></h2>
      <div className="g-bar">
        <motion.i initial={{ flexGrow: 0 }} animate={{ flexGrow: r.home_win_pct }} className="h" />
        <motion.i initial={{ flexGrow: 0 }} animate={{ flexGrow: r.draw_pct }} className="d" />
        <motion.i initial={{ flexGrow: 0 }} animate={{ flexGrow: r.away_win_pct }} className="a" />
      </div>
      <div className="g-stats">
        <div><b>{r.home_win_pct.toFixed(1)}%</b><span>{home.name}</span></div>
        <div><b>{r.draw_pct.toFixed(1)}%</b><span>Draw</span></div>
        <div><b>{r.away_win_pct.toFixed(1)}%</b><span>{away.name}</span></div>
        <div><b>{r.home_expected_goals.toFixed(2)} – {r.away_expected_goals.toFixed(2)}</b><span>Expected goals</span></div>
      </div>
      <Coach m={m} />
    </motion.div>
  )
}

function Coach({ m }) {
  if (!m.insight && !m.coachLoading && !m.coachError) return null
  return (
    <motion.aside className="g-coach" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <p className="g-coach-h">Coach's read. <span>Written by Gemini from the simulation.</span></p>
      {m.coachLoading && <div className="g-shimmer"><i /><i /><i /></div>}
      {m.coachError && <p className="g-coach-p">The coach is offline right now. <span>The odds are still the real simulation.</span></p>}
      {coachSections(m.insight).map((s, i) => (
        <p key={i} className="g-coach-p"><strong>{COACH_TITLES[i] ?? "Note"}.</strong> <span><Rich text={s} /></span></p>
      ))}
    </motion.aside>
  )
}

export default function Godela({ m, switcher }) {
  const { teams, setup, set } = m
  const [step, setStep] = useState(0)
  const [view, setView] = useState("pitch")
  const questions = [
    { q: "Who's playing at home?", key: "home", kind: "team", other: setup.away },
    { q: "Who are they playing?", key: "away", kind: "team", other: setup.home },
    { q: `${setup.home?.name ?? "Home"} line up in…`, key: "homeFormation", kind: "form" },
    { q: `${setup.away?.name ?? "Away"} line up in…`, key: "awayFormation", kind: "form" },
    { q: "Play it 10,000 times?", kind: "go" },
  ]
  const asking = step < questions.length
  const cur = questions[Math.min(step, questions.length - 1)]
  const answer = cur.key ? setup[cur.key] : null
  const answerText = answer ? (answer.name ?? answer) : ""

  const send = async () => {
    if (cur.kind === "go") {
      setStep(questions.length)
      await m.simulate()
      setView("odds")
    } else if (answer) setStep(step + 1)
  }
  const restart = () => { m.reset(); setView("pitch"); setStep(0) }

  return (
    <div className="g-root">
      <header className="g-top">
        <span className="g-brand"><StarMark /> PitchPulse</span>
        <div className="g-right">
          {switcher}
          <a className="g-outline" href="https://github.com/JohnSang16/PitchPulse-AI" target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </header>

      <main className="g-frame">
        <div className="g-card">
          <span className="g-tag"><i /> PitchPulse output</span>
          {m.result && (
            <div className="g-toggle" role="tablist">
              {["pitch", "odds"].map(v => <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{v === "pitch" ? "Lineups" : "Odds"}</button>)}
            </div>
          )}

          <AnimatePresence mode="wait">
            {view === "odds" && m.result ? <Odds key="odds" m={m} /> : (
              <motion.div key="pitch" className="g-pitch-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <WirePitch m={m} />
              </motion.div>
            )}
          </AnimatePresence>

          <span className="g-caption">
            {setup.home ? `${setup.home.name} ${setup.homeFormation}` : "Home"} · {setup.away ? `${setup.away.name} ${setup.awayFormation}` : "Away"}
          </span>

          {asking && step > 0 && <button className="g-arrow l" onClick={() => setStep(step - 1)} aria-label="Previous question">‹</button>}
          {asking && answer && cur.kind !== "go" && <button className="g-arrow r" onClick={send} aria-label="Next question">›</button>}
        </div>

        <div className="g-ask">
          <AnimatePresence mode="wait">
            {asking && cur.kind !== "go" && (
              <motion.div key={step} className="g-chips" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.18 }}>
                {cur.kind === "team" ? teams.map(t => (
                  <button key={t.id} disabled={cur.other?.id === t.id} className={answer?.id === t.id ? "on" : ""} onClick={() => set(cur.key, t)}>{t.name}</button>
                )) : FORMATIONS.map(f => (
                  <button key={f} className={answer === f ? "on" : ""} onClick={() => set(cur.key, f)}>{f}</button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="g-prompt">
            {asking ? (
              <>
                <span className={answerText ? "ink" : ""}>{answerText ? `${cur.q.replace("…", "")} ${answerText}` : cur.q}</span>
                <button className="g-send" onClick={send} disabled={cur.kind !== "go" && !answer} aria-label="Send">↑</button>
              </>
            ) : (
              <>
                <span>{m.simLoading ? "Simulating 10,000 matches…" : "Try another matchup."}</span>
                <button className="g-send" onClick={restart} disabled={m.simLoading} aria-label="New match">↻</button>
              </>
            )}
          </div>
          {m.error && <p className="g-err">{m.error}</p>}
        </div>
      </main>
    </div>
  )
}
