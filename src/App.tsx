import { useEffect, useRef, useState } from 'react'
import { Atmosphere, Lock, Moon } from './Atmosphere'
import { Countdown, useMidnight } from './Countdown'
import { Envelope } from './Envelope'
import { Letter } from './Letter'
import { LetterSound } from './sound'

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

function useSoundControl(sound: LetterSound) {
  const [enabled, setEnabled] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const desired = useRef(false)
  async function toggle() {
    desired.current = !desired.current
    const wanted = desired.current
    const result = await sound.setEnabled(wanted)
    if (wanted !== desired.current) return
    desired.current = result
    setEnabled(result)
    setUnavailable(wanted && !result)
    if (result) sound.handle(.5)
  }
  return (
    <button type="button" data-testid="sound" className="sound" onClick={toggle}
      aria-label="Sound" aria-pressed={enabled}>
      <span className="wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
      {unavailable ? 'Sound unavailable' : enabled ? 'Sound on' : 'Sound off'}
    </button>
  )
}

export function App() {
  const [sound] = useState(() => new LetterSound())
  const [reduced, setReduced] = useState(motionQuery.matches)
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'reading'>('sealed')
  const soundControl = useSoundControl(sound)
  const seconds = useMidnight(sound)
  const ready = seconds === 0

  useEffect(() => {
    const change = () => setReduced(motionQuery.matches)
    motionQuery.addEventListener('change', change)
    return () => {
      sound.dispose()
      motionQuery.removeEventListener('change', change)
    }
  }, [sound])

  return (
    <main className={`scene ${ready ? 'ready' : 'waiting'} ${phase}`}>
      <Atmosphere ready={ready} />
      {phase !== 'reading' && soundControl}
      <section className="composition" aria-label="A letter for 2027">
        <div className="sky">
          <Moon />
          {ready ? (
            <div key="new-year" className="new-year">
              <h1>Happy New Year,</h1>
              <p>Aartii</p>
            </div>
          ) : (
            <div key="waiting" className="waiting-copy">
              <h1>A letter <em>for</em> <span>2027</span></h1>
              <Countdown seconds={seconds} />
            </div>
          )}
        </div>
        <Envelope ready={ready} reduced={reduced} sound={sound} phase={phase}
          onStart={() => setPhase('opening')} onRead={() => setPhase('reading')} />
        <div className="invitation" role="status">
          <div className="caption" key={String(ready)}>
            <Lock ready={ready} />
            {ready ? <span>Break the seal to open your letter</span> :
              <span>Opens at 12:19 AM <b>·</b> 1 Jan 2027 IST</span>}
          </div>
        </div>
      </section>
      {phase === 'reading' && (
        <Letter reducedMotion={reduced} onClose={() => setPhase('sealed')}>
          {soundControl}
        </Letter>
      )}
    </main>
  )
}
