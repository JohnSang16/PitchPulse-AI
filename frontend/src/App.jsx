import { Analytics } from "@vercel/analytics/react"
import { useMatch } from "./useMatch"
import Teamo from "./themes/Teamo"

export default function App() {
  const m = useMatch()
  return (
    <>
      <Teamo m={m} />
      <Analytics />
    </>
  )
}
