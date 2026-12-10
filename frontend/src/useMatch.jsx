import { useEffect, useState } from "react"
import client from "./api/client"
import { formations } from "./components/pitch/formations"

export const CLUB_COLORS = {
  ARS: "#e11d2a", MCI: "#5aa9df", LIV: "#c8102e", MUN: "#da291c",
  CHE: "#1f4fa3", TOT: "#1c2554", NEW: "#3a3a3a", AVL: "#7a1f45",
}
// Club crests served by football-data.org's public crest CDN
const CREST_IDS = { ARS: 57, MCI: 65, LIV: 64, MUN: 66, CHE: 61, TOT: 73, NEW: 67, AVL: 58 }
export function Crest({ team, size = 20 }) {
  const id = CREST_IDS[team?.short_name]
  if (!id) return null
  return <img src={`https://crests.football-data.org/${id}.svg`} alt="" width={size} height={size} style={{ objectFit: "contain", flexShrink: 0 }} />
}

// Same model as backend/app/services/monte_carlo.py, used only to animate the reel.
export function expectedGoals(home, away) {
  return [home.attack_rating / away.defense_rating * 1.1, away.attack_rating / home.defense_rating]
}
export function poisson(l) {
  let k = 0, p = 1
  const L = Math.exp(-l)
  do { k++; p *= Math.random() } while (p > L)
  return k - 1
}

export const FORMATIONS = Object.keys(formations)

// Pitch geometry shared by both themes: W x H viewBox, home attacks left to right.
export const W = 1050, H = 680
export function slots(formation, isAway) {
  return formations[formation].map(s => {
    const hx = 40 + s.x * 1.05
    return { role: s.name, x: isAway ? W - hx : hx, y: 40 + (s.y / 440) * (H - 80) }
  })
}
export const lastName = p => p?.name?.split(" ").pop()

export function verdict(home, away, r) {
  const gap = Math.abs(r.home_win_pct - r.away_win_pct)
  if (r.draw_pct >= Math.max(r.home_win_pct, r.away_win_pct)) return ["Too close to call.", "A draw is the single most likely result."]
  const fav = r.home_win_pct > r.away_win_pct ? home : away
  if (gap < 6) return [`${fav.name} edge it.`, "Barely. This one is a coin flip."]
  if (gap < 20) return [`${fav.name} are favourites.`, "But nothing is certain over 90 minutes."]
  return [`${fav.name} should win this.`, "Comfortably, across ten thousand replays."]
}

export const coachSections = insight =>
  (insight ?? "").split(/\n\n+/).map(s => s.trim()).filter(Boolean)
    // drop Gemini's own "**1. Heading**" line (we show our own titles), then any leftover "1." prefix
    .map(s => s.replace(/^\*\*[^*\n]+\*\*\s*\n/, "").replace(/^\*{0,2}\d+[.)]\*{0,2}\s*/, "").trim())

export const COACH_TITLES = ["Overview", "Key battle", "Home plan", "Away plan"]

export function Rich({ text }) {
  return text.split(/(\*\*.*?\*\*)/g).map((p, i) => p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p)
}

// Streams the coach's read token by token. Falls back to the one-shot endpoint
// (revealed word by word) if the streaming route isn't deployed yet.
async function streamCoach(body, setInsight) {
  const res = await fetch("/api/coach/stream", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  })
  if (res.status === 404) {
    const full = (await client.post("/coach", body)).data.insight
    const words = full.split(/(\s+)/)
    for (let i = 1; i <= words.length; i += 6) {
      setInsight(words.slice(0, i).join(""))
      await new Promise(r => setTimeout(r, 16))
    }
    setInsight(full)
    return
  }
  if (!res.ok || !res.body) throw new Error("coach unavailable")
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let text = ""
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    text += dec.decode(value, { stream: true })
    if (text.includes("[[coach-error]]")) throw new Error("coach failed")
    setInsight(text)
  }
}

const SAVE_KEY = "pitchpulse:last-match"
const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) } catch { return null } })()

export function useMatch() {
  const [teams, setTeams] = useState([])
  const [players, setPlayers] = useState(saved?.players ?? {})
  const [setup, setSetup] = useState(saved?.setup ?? { home: null, away: null, homeFormation: "4-3-3", awayFormation: "4-4-2" })
  const [result, setResult] = useState(saved?.result ?? null)
  const [simLoading, setSimLoading] = useState(false)
  const [insight, setInsight] = useState(saved?.insight ?? null)
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const load = () => client.get("/teams").then(r => setTeams(r.data))
    // one retry: a cold start can drop the first request
    load().catch(() => new Promise(r => setTimeout(r, 3000)).then(load))
      .catch(() => setError("Couldn't load teams. Refresh to try again."))
  }, [])

  const set = (key, v) => {
    setSetup(s => ({ ...s, [key]: v }))
    if ((key === "home" || key === "away") && v && !players[v.id]) {
      client.get(`/teams/${v.id}/players`).then(r => setPlayers(p => ({ ...p, [v.id]: r.data.players })))
    }
  }

  // Keep the last finished match across reloads (only once the coach is done writing).
  useEffect(() => {
    if (coachLoading) return
    if (!result) return localStorage.removeItem(SAVE_KEY)
    const keep = { [setup.home?.id]: players[setup.home?.id], [setup.away?.id]: players[setup.away?.id] }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ setup, result, insight, players: keep }))
  }, [result, insight, coachLoading, setup, players])

  const reset = () => { setResult(null); setInsight(null); setCoachError(false); setError(null) }

  const simulate = async () => {
    const { home, away, homeFormation, awayFormation } = setup
    const body = { home_team_id: home.id, away_team_id: away.id, home_formation: homeFormation, away_formation: awayFormation }
    reset(); setSimLoading(true)
    let sim
    try {
      sim = (await client.post("/simulate", body)).data
      setResult(sim)
    } catch {
      setError("Simulation failed. Try again.")
      return
    } finally {
      setSimLoading(false)
    }
    setCoachLoading(true)
    try {
      await streamCoach({ ...body, simulation: sim }, setInsight)
    } catch {
      setCoachError(true)
    } finally {
      setCoachLoading(false)
    }
  }

  return { teams, players, setup, set, result, simLoading, insight, coachLoading, coachError, error, simulate, reset }
}
