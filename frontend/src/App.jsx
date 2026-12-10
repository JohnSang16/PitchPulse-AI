import { useState } from "react"
import { Analytics } from "@vercel/analytics/react"
import { useMatch } from "./useMatch"
import Godela from "./themes/Godela"
import Teamo from "./themes/Teamo"

const THEMES = { godela: Godela, teamo: Teamo }

export default function App() {
  const [theme, setTheme] = useState(() => {
    const t = new URLSearchParams(location.search).get("theme")
    return THEMES[t] ? t : "godela"
  })
  const m = useMatch()
  const View = THEMES[theme]

  const pick = t => {
    setTheme(t)
    history.replaceState(null, "", `?theme=${t}`)
  }

  const switcher = (
    <div className={`switch ${theme}`} role="group" aria-label="Design">
      {Object.keys(THEMES).map(t => <button key={t} className={t === theme ? "on" : ""} onClick={() => pick(t)}>{t}</button>)}
    </div>
  )

  return (
    <>
      <View m={m} switcher={switcher} />
      <Analytics />
    </>
  )
}
