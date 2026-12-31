import { useEffect, useState } from 'react'
import type { LetterSound } from './sound'

// Opening time in Asia/Kolkata. Use an explicit offset even when the visitor travels.
export const MIDNIGHT = Date.parse('2027-01-01T00:19:00+05:30')

function secondsLeft() {
  return Math.max(0, Math.ceil((MIDNIGHT - Date.now()) / 1000))
}

export function useMidnight(sound: LetterSound) {
  const [seconds, setSeconds] = useState(secondsLeft)

  useEffect(() => {
    let timer: number
    let previous = secondsLeft()

    // Schedule the next digit boundary afresh. Late callbacks never accumulate drift.
    function refresh() {
      clearTimeout(timer)
      const ms = MIDNIGHT - Date.now()
      const current = Math.max(0, Math.ceil(ms / 1000))
      if (current < previous) {
        if (!current) sound.chime()
        else if (!document.hidden) sound.tick()
      }
      previous = current
      setSeconds(current)
      if (ms > 0) timer = window.setTimeout(refresh, ms % 1000 || 1000)
    }

    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [sound])

  return seconds
}

const units = ['Days', 'Hours', 'Minutes', 'Seconds']

export function Countdown({ seconds }: { seconds: number }) {
  const values = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
  return (
    <div role="timer" aria-label="Time until 12:19 AM in India" className="countdown" data-testid="countdown">
      {units.map((name, i) => (
        <div className="unit" key={name}>
          <span className="digits">
            {String(values[i]).padStart(2, '0').split('').map((n, place) =>
              <span key={place + '-' + n}>{n}</span>
            )}
          </span>
          <span className="unit-name">{name}</span>
        </div>
      ))}
    </div>
  )
}
