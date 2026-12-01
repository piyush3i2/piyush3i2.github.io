import { Suspense, lazy, useEffect, useState } from 'react'
import { startStory, getLenis, ScrollTrigger } from './lib/story'
import Intro from './ui/Intro'
import HUD from './ui/HUD'
import { Prologue } from './sections/Opening'
import { Status, Log, Quests } from './sections/Record'
import { Gates, Skills, Arise } from './sections/Endgame'
import { Lab } from './sections/Lab'
import { Roadmap } from './sections/Roadmap'

const World = lazy(() => import('./three/World'))

export default function App() {
  const [awake, setAwake] = useState(false)
  const [introDone, setIntroDone] = useState(false)

  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    startStory()
    // fonts change layout, so re-measure pins and chapter anchors once loaded
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
  }, [])

  const accept = () => {
    setAwake(true)
    getLenis()?.start()
    ScrollTrigger.refresh()
  }

  return (
    <>
      <div className="world-wrap" aria-hidden="true">
        <Suspense fallback={null}>
          <World awake={awake} />
        </Suspense>
      </div>
      <div className="atmos" aria-hidden="true" />

      <HUD active={awake} />

      <main className={`story ${awake ? 'is-awake' : ''}`}>
        <Prologue awake={awake} />
        <Status />
        <Log />
        <Quests />
        <Gates />
        <Lab />
        <Skills />
        <Roadmap />
        <Arise />
      </main>

      {!introDone && <Intro onAccept={accept} onDone={() => setIntroDone(true)} />}
    </>
  )
}
