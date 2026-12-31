import { gsap } from 'gsap'
import type { LetterSound } from './sound'

export function openEnvelope(
  shell: HTMLElement, sound: LetterSound, reduced: boolean, showLetter: () => void,
) {
  return gsap.context(() => {
    const timeline = gsap.timeline({
      onComplete: () => {
        sound.unfold()
        showLetter()
      },
    })
    if (reduced) {
      sound.crack()
      timeline.to('.seal', { opacity: 0, duration: .14 })
        .call(() => sound.slide())
        .to('.packet', { opacity: 0, duration: .16 })
      return
    }

    // The fold pivots around its top edge. Once it's edge-on, move it behind the pocket.
    timeline
      .to('.packet', { rotation: 0, yPercent: 12, duration: .9, ease: 'power2.inOut' }, 0)
      .to('.seal', { scale: .92, duration: .13, ease: 'power2.in' }, 0)
      .call(() => sound.crack(), [], .13)
      .set('.wax-whole', { visibility: 'hidden' }, .13)
      .set('.wax-piece', { visibility: 'visible' }, .13)
      .to('.wax-left', { xPercent: -7, yPercent: 3, rotation: -6, duration: .09 }, .13)
      .to('.wax-right', { xPercent: 7, yPercent: -2, rotation: 7, duration: .09 }, .13)
      .to('.wax-left', { xPercent: -61, yPercent: 71, rotation: -43, duration: .43, ease: 'power2.in' }, .22)
      .to('.wax-right', { xPercent: 74, yPercent: 50, rotation: 35, duration: .43, ease: 'power2.in' }, .22)
      .to('.seal', { opacity: 0, duration: .22 }, .42)
      .call(() => sound.flap(), [], .39)
      .to('.lid', { rotationX: 179, duration: .78, ease: 'power2.inOut' }, .39)
      .to('.lid-shade', { opacity: .52, duration: .37 }, .39)
      .set('.lid', { zIndex: 1 }, .78)
      .call(() => sound.slide(), [], 1.04)
      .to('.insert', { yPercent: -111, rotation: -2.6, duration: .77, ease: 'power2.inOut' }, 1.04)
      .to('.packet', { yPercent: 25, duration: .74, ease: 'power2.inOut' }, 1.04)
      .set('.insert', { zIndex: 8 }, 1.81)
      .to('.pocket, .lid, .back', { y: '18vh', opacity: 0, duration: .45, ease: 'power2.in' }, 1.81)
      .to('.insert', { yPercent: -85, rotation: -1.6, scale: 1.045, duration: .41, ease: 'sine.inOut' }, 1.81)
  }, shell)
}
