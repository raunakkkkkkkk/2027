import { memo } from 'react'
import type { CSSProperties } from 'react'

// Give each speck a fixed trajectory, so clock renders never restart the motion.
const dust = Array.from({ length: 78 }, (_, i) => ({
  left: ((i * 41.31 + 14) % 100) + '%',
  top: ((i * i * 3.133 + 3.87 * i + 12) % 100) + '%',
  '--size': (i % 11 === 0 ? 3.1 : 0.9 + (i % 5) * .31) + 'px',
  '--light': .23 + (i % 7) * .089,
  animationDelay: -(i * 1.91 % 13) + 's',
  animationDuration: (6 + (i * 2.63 % 9)) + 's',
} as CSSProperties))

export const Atmosphere = memo(function Atmosphere({ ready }: { ready: boolean }) {
  return (
    <div className="atmosphere" aria-hidden="true">
      <div className="candle-light" />
      {dust.map((style, i) => <i key={i} style={style} />)}
      {ready && <div className="midnight-glow" />}
    </div>
  )
})

export function Moon() {
  return (
    <div className="moon" aria-hidden="true">
      <svg viewBox="0 0 92 50" fill="currentColor">
        <path d="M49.9 5.8A19.6 19.6 0 1 0 65 32.1 17.7 17.7 0 0 1 49.9 5.8Z"/>
        <path d="M56 9q.9 9 6 10-5 .8-6 10-.9-9.2-6-10 5-.9 6-10M68 2q.6 5 4.5 6-4 .7-4.5 6-.5-5.3-4.5-6 4-.9 4.5-6M19 12q.5 5 4 5.7-3.5.8-4 5.8-.5-5-4-5.8 3.5-.7 4-5.7"/>
        <circle cx="23" cy="34" r="1.1"/><circle cx="70" cy="25" r="1.2"/>
        <circle cx="31" cy="7" r="1"/><circle cx="62" cy="41" r=".9"/>
        <path d="m5 22 2.5 4L5 30l-2.5-4Zm82 0 2.5 4-2.5 4-2.5-4Z"/>
      </svg>
    </div>
  )
}

export function Lock({ ready }: { ready: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" fill="none"
      strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="10.5" width="14" height="11" rx="2.3" />
      <path d={ready ? 'M8 10.5V7a4.3 4.3 0 0 1 8.4-1.5' : 'M8 10.5V7a4 4 0 0 1 8 0v3.5'} />
      <path d="M12 15v2.4" strokeWidth="2" />
    </svg>
  )
}
