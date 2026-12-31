import type { LetterSound } from './sound'

type Pose = { x: number; y: number; pitch: number; yaw: number; twist: number; lift: number }
const flat = (): Pose => ({ x: 0, y: 0, pitch: 0, yaw: 0, twist: 0, lift: 0 })
const fields = Object.keys(flat()) as (keyof Pose)[]

// Pointer and keyboard share the same spring. The movable shell and the folding
// paper inside it use separate transforms, so a release can't interrupt the flap.
export function bindMotion(shell: HTMLElement, sound: LetterSound, reduced: boolean) {
  const pose = flat()
  const speed = flat()
  let goal = flat()
  let frame = 0
  let last = 0
  let drag: { id: number; x: number; y: number; moved: boolean } | null = null
  let discardClick = false

  function render(now: number) {
    frame = 0
    const dt = Math.max(.001, Math.min(.032, (now - last) / 1000))
    last = now
    let active = false
    const pull = drag ? 540 : 240
    const damping = drag ? 40 : 19
    // Two small integration steps keep the spring stable on slower phones.
    for (const field of fields) {
      for (let i = 0; i < 2; i++) {
        speed[field] += ((goal[field] - pose[field]) * pull - speed[field] * damping) * dt / 2
        pose[field] += speed[field] * dt / 2
      }
      if (Math.abs(goal[field] - pose[field]) + Math.abs(speed[field]) < .006) {
        pose[field] = goal[field]
        speed[field] = 0
      } else active = true
    }
    const { x, y, pitch, yaw, twist, lift } = pose
    shell.style.transform = `translate3d(${x}px,${y}px,0) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${twist}deg) scale(${1 + lift * .025})`
    shell.style.setProperty('--lift', String(Math.max(0, lift)))
    if (active) frame = requestAnimationFrame(render)
  }
  function wake() {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(render)
  }

  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || drag) return
    discardClick = false
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    const capture = (e.target as Element).closest('button') ?? shell
    capture.setPointerCapture(e.pointerId)
    shell.classList.add('held')
    sound.handle(.2)
    if (!reduced) { goal.lift = 1; wake() }
  }

  function move(e: PointerEvent) {
    if (!e.isPrimary) return
    if (drag) {
      if (drag.id !== e.pointerId) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < 6) return
      drag.moved = true
      sound.handle(Math.hypot(e.movementX, e.movementY) / 20)
      if (reduced) return
      const limitX = Math.min(shell.clientWidth * .44, innerWidth * .25)
      const limitY = Math.min(shell.clientHeight * .65, innerHeight * .21)
      goal.x = limitX * Math.tanh(dx / limitX * .86)
      goal.y = limitY * Math.tanh(dy / limitY * .86)
      goal.pitch = -goal.y / limitY * 7
      goal.yaw = goal.x / limitX * 8
      goal.twist = goal.x / limitX * 6
    } else {
      if (e.pointerType === 'touch' || reduced) return
      const rect = shell.getBoundingClientRect()
      goal.pitch = (.5 - (e.clientY - rect.top) / rect.height) * 10
      goal.yaw = ((e.clientX - rect.left) / rect.width - .5) * 11
      goal.lift = .38
    }
    wake()
  }

  function release(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    discardClick = drag.moved || e.type === 'pointercancel'
    if (drag.moved) sound.handle(.35)
    drag = null
    shell.classList.remove('held')
    goal = flat()
    wake()
  }

  function leave() {
    if (!drag && !reduced) { goal = flat(); wake() }
  }

  function nudge(e: KeyboardEvent) {
    const axes: Record<string, number[]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    }
    const axis = axes[e.key]
    if (!axis || drag || e.altKey || e.metaKey || e.ctrlKey) return
    e.preventDefault()
    if (e.repeat) return
    sound.handle(.45)
    if (!reduced) {
      speed.x = axis[0] * 570
      speed.y = axis[1] * 570
      speed.twist = axis[0] * 48
      wake()
    }
  }

  // Pointer capture can synthesize a final click even when the seal was dragged.
  function click(e: MouseEvent) {
    if (discardClick && e.detail !== 0) {
      e.preventDefault()
      e.stopPropagation()
    }
    discardClick = false
  }
  const controller = new AbortController()
  const options = { signal: controller.signal }
  shell.addEventListener('pointerdown', down, options)
  shell.addEventListener('pointermove', move, options)
  shell.addEventListener('pointerup', release, options)
  shell.addEventListener('pointercancel', release, options)
  shell.addEventListener('lostpointercapture', release, options)
  shell.addEventListener('pointerleave', leave, options)
  shell.addEventListener('keydown', nudge, options)
  shell.addEventListener('click', click, { ...options, capture: true })

  return () => {
    controller.abort()
    cancelAnimationFrame(frame)
    shell.classList.remove('held')
    shell.style.removeProperty('transform')
    shell.style.removeProperty('--lift')
  }
}
