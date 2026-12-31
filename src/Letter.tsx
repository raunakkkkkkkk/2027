import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import message from './message.txt?raw'
import './letter.css'

const greetingEnd = message.indexOf('\n')
const signoffStart = message.lastIndexOf('\n') + 1

function Ornament() {
  return (
    <svg className="letter-ornament" aria-hidden="true" viewBox="0 0 164 32" fill="currentColor">
      <path d="M0 16 54 15.4 58 16 54 16.6ZM164 16 110 15.4 106 16 110 16.6Z" />
      <path d="M82 0Q83.3 15 94 16Q83.3 17 82 32Q80.7 17 70 16Q80.7 15 82 0Z" />
      <path d="m64 13 2 3-2 3-2-3Zm36 0 2 3-2 3-2-3Z" />
      <path d="M75 9 89 23M89 9 75 23" stroke="currentColor" strokeWidth=".75" />
    </svg>
  )
}

type LetterProps = {
  onClose: () => void
  reducedMotion: boolean
  children: ReactNode
}

export function Letter({ onClose, reducedMotion, children }: LetterProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const paperRef = useRef<HTMLElement>(null)
  const foldRef = useRef<HTMLDivElement>(null)
  const closing = useRef<gsap.core.Tween | null>(null)

  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    const paper = paperRef.current!
    const fold = foldRef.current!
    dialog.showModal()

    const animation = gsap.context(() => {
      if (reducedMotion) return
      // The first panel pivots around the crease. Reveal the ink as it turns edge-on.
      const panel = fold.offsetHeight
      const insert = document.querySelector('.insert')!.getBoundingClientRect()
      const scale = insert.width / paper.offsetWidth
      const scaleY = insert.height / panel
      const y = insert.top - paper.getBoundingClientRect().top - panel * scaleY
      const bottom = paper.offsetHeight - 2 * panel
      gsap.timeline({ defaults: { ease: 'power2.inOut' } })
        .from(dialog, { opacity: 0, duration: 0.18 }, 0)
        .from(paper, { y, scaleX: scale, scaleY, rotation: -1.6, duration: 0.63, clearProps: 'transform' }, 0)
        .fromTo(paper, { clipPath: `inset(${panel}px 0 ${bottom}px)` },
          { clipPath: `inset(${panel}px 0 0px)`, duration: 0.29 }, 0)
        .fromTo(fold, { visibility: 'visible', rotationX: 0, transformPerspective: 1800 },
          { rotationX: 90, duration: 0.22, ease: 'power1.in' }, 0.07)
        .set(fold, { visibility: 'hidden' }, 0.29)
        .to(paper, { clipPath: 'inset(0px 0 0px)', duration: 0.29,
          ease: 'power2.out', clearProps: 'clipPath' }, 0.29)
        .from('.letter-close', { opacity: 0, duration: 0.22 }, 0.32)
    }, dialog)

    return () => {
      closing.current?.kill()
      closing.current = null
      animation.revert()
      dialog.close()
    }
  }, [reducedMotion])

  function dismiss() {
    if (closing.current) return
    if (reducedMotion) {
      onClose()
      return
    }
    closing.current = gsap.to(dialogRef.current, {
      opacity: 0, duration: 0.22, ease: 'power1.inOut', overwrite: 'auto', onComplete: onClose,
    })
  }

  return (
    <dialog
      className="letter-view"
      ref={dialogRef}
      aria-label="Letter for Aartii"
      onCancel={(event) => { event.preventDefault(); dismiss() }}
    >
      <div
        className="letter-scroll"
        role="document"
        tabIndex={0}
        onClick={(event) => { if (event.target === event.currentTarget) dismiss() }}
      >
        <article className="letter-paper" ref={paperRef}>
          <Ornament />
          <div className="letter-ink" data-testid="message">
            <span className="letter-greeting">{message.slice(0, greetingEnd)}</span>
            {message.slice(greetingEnd, signoffStart)}
            <span className="letter-signoff">{message.slice(signoffStart)}</span>
          </div>
          <Ornament />
          <div className="letter-fold" ref={foldRef} aria-hidden="true" />
        </article>
      </div>
      <button className="letter-close" aria-label="Close letter" type="button" data-testid="close" onClick={dismiss}>
        <svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none">
          <path d="M4 4 16 16M4 16 16 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>
      {children}
    </dialog>
  )
}
