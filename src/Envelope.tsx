import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { MIDNIGHT } from './Countdown'
import type { LetterSound } from './sound'
import { bindMotion } from './motion'
import { openEnvelope } from './opening'
import './envelope.css'

type Props = {
  sound: LetterSound
  reduced: boolean
  ready: boolean
  phase: 'sealed' | 'opening' | 'reading'
  onStart: () => void
  onRead: () => void
}

export function Envelope({ sound, reduced, ready, phase, onStart, onRead }: Props) {
  const shell = useRef<HTMLDivElement>(null)
  const seal = useRef<HTMLButtonElement>(null)
  const opening = useRef<gsap.Context | null>(null)
  const busy = phase !== 'sealed'

  useLayoutEffect(() => {
    if (busy) return
    const unbind = bindMotion(shell.current!, sound, reduced)
    return unbind
  }, [busy, sound, reduced])

  useLayoutEffect(() => {
    if (!busy && opening.current) {
      opening.current.revert()
      opening.current = null
      seal.current?.focus({ preventScroll: true })
    }
  }, [busy])

  useLayoutEffect(() => () => opening.current?.revert(), [])

  function activate() {
    if (opening.current || busy) return
    if (!ready || Date.now() < MIDNIGHT) {
      sound.handle(.35)
      if (!reduced) {
        const notice = shell.current?.closest('.composition')?.querySelector('.caption')
        if (notice) gsap.fromTo(notice, { opacity: .6, scale: .985 },
          { opacity: 1, scale: 1, duration: .55, ease: 'back.out(3)', overwrite: true })
      }
      return
    }
    onStart()
    opening.current = openEnvelope(shell.current!, sound, reduced, onRead)
  }

  return (
    <div className="stage">
      <div className="envelope" ref={shell} data-testid="envelope">
        <div className="packet">
          <div className="back stock" aria-hidden="true" />
          <div className="insert stock" aria-hidden="true"><span>✧</span></div>
          <div className="pocket" aria-hidden="true">
            <div className="wing left stock" />
            <div className="wing right stock" />
            <div className="base-shadow">
              <div className="base-fold stock" />
            </div>
          </div>
          <div className="lid" aria-hidden="true">
            <div className="lid-front">
              <div className="lid-face stock">
                <svg className="edging" viewBox="0 0 600 225" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="foil" x1="0" x2="1">
                      <stop stopColor="#91602d"/><stop offset=".21" stopColor="#dbad5a" />
                      <stop offset=".49" stopColor="#9a6232"/><stop offset=".75" stopColor="#bf9357" />
                      <stop offset="1" stopColor="#815327" />
                    </linearGradient>
                  </defs>
                  <path d="M5 -6 300 210 595 -6" fill="none" stroke="url(#foil)" strokeWidth="1.45" />
                </svg>
                <span className="dedication">For Aartii</span>
                <div className="lid-shade" />
              </div>
            </div>
            <div className="lid-inside stock" />
          </div>
          <button className="seal" type="button" ref={seal} data-testid="seal"
            aria-label={ready ? 'Break the wax seal and open the letter' : 'Wax seal, locked until 12:19 AM on 1 January 2027 IST'}
            aria-disabled={!ready || busy} onClick={activate}>
            <span className="wax">
              <span className="wax-whole" />
              <span className="wax-piece wax-left" />
              <span className="wax-piece wax-right" />
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
