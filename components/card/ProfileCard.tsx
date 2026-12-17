'use client'
import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'framer-motion'
import { Briefcase, GraduationCap, MapPin, RotateCw, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { QR_PATH, QR_SIZE } from './qr'

/*
 * A two-sided profile card floating in 3D, designed as a component datasheet. Front: the profile
 * sheet (name, role, study, location). Back: a pinout of who I am off the clock, plus a QR code. Drag to turn it (with momentum, it settles on the nearest
 * face), click/tap or the Flip button to flip it, and on desktop it leans toward the cursor.
 *
 * Sizes inside the card are in `cqw` (the stage is a size container), so the card's contents
 * scale with the card at every width.
 */

const DRAG_DEG_PER_PX = 0.55
const MAX_TILT_X = 40
const HOVER_TILT = { x: 9, y: 13 }
const CLICK_SLOP_PX = 5
const THICKNESS_REM = 0.3
const EDGE_SLICES = 7
/** Within this many degrees of a face, the card counts as at rest (see `flat`). */
const REST_DEG = 0.05

/** Odd half-turns show the back. */
const showsBack = (deg: number) => ((Math.round(deg / 180) % 2) + 2) % 2 === 1
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

type Drag = {
  x: number
  y: number
  startY: number
  startX: number
  moved: boolean
  samples: { x: number; y: number; t: number }[]
}

export function ProfileCard({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const visible = useInView(stageRef)
  const seen = useInView(stageRef, { once: true, amount: 0.6 })

  // Turned by drag and flips (degrees, unbounded); plus a separate springy lean toward the cursor.
  const spinY = useMotionValue(0)
  const spinX = useMotionValue(0)
  const leanX = useSpring(0, { stiffness: 140, damping: 18 })
  const leanY = useSpring(0, { stiffness: 140, damping: 18 })
  const rotateY = useTransform(() => spinY.get() + leanY.get())
  const rotateX = useTransform(() => spinX.get() + leanX.get())

  // Light catching the laminate: the sheen slides as the card turns.
  const sheenX = useTransform(() => 50 - Math.sin((rotateY.get() * Math.PI) / 180) * 70)
  const sheenY = useTransform(() => 50 + Math.sin((rotateX.get() * Math.PI) / 180) * 70)
  const sheenPos = useMotionTemplate`${sheenX}% ${sheenY}%`

  const [back, setBack] = useState(false)
  useMotionValueEvent(spinY, 'change', (v) => setBack(showsBack(v)))

  // Perspective makes the browser resample the whole card, which softens text and the photo even
  // when it is facing you squarely. So it is only on while the card is actually turned (dragged,
  // flipping or leaning toward the cursor); at rest the card renders flat and sharp.
  const [flat, setFlat] = useState(true)
  const updateFlat = () => {
    const y = rotateY.get()
    setFlat(Math.abs(y - Math.round(y / 180) * 180) < REST_DEG && Math.abs(rotateX.get()) < REST_DEG)
  }
  useMotionValueEvent(rotateY, 'change', updateFlat)
  useMotionValueEvent(rotateX, 'change', updateFlat)

  const anims = useRef<AnimationPlaybackControls[]>([])
  const touched = useRef(false)
  const drag = useRef<Drag | null>(null)

  const stopAll = () => {
    anims.current.forEach((a) => a.stop())
    anims.current = []
  }

  /** Spring to the nearest face, carrying the release velocity (deg/s). */
  const settle = useCallback(
    (vy = 0, vx = 0) => {
      const target = Math.round((spinY.get() + vy * 0.2) / 180) * 180
      if (reduce) {
        spinY.set(target)
        spinX.set(0)
        return
      }
      anims.current = [
        animate(spinY, target, { type: 'spring', velocity: vy, stiffness: 110, damping: 15 }),
        animate(spinX, 0, { type: 'spring', velocity: vx, stiffness: 160, damping: 16 }),
      ]
    },
    [reduce, spinX, spinY]
  )

  const flip = useCallback(
    (dir: 1 | -1 = 1) => {
      touched.current = true
      stopAll()
      const target = Math.round(spinY.get() / 180) * 180 + 180 * dir
      if (reduce) {
        spinY.set(target)
        spinX.set(0)
        return
      }
      anims.current = [
        animate(spinY, target, { type: 'spring', stiffness: 80, damping: 13 }),
        animate(spinX, 0, { type: 'spring', stiffness: 160, damping: 16 }),
      ]
    },
    [reduce, spinX, spinY]
  )

  // The first time the card is properly in view, it half-turns and back: "I have another side".
  useEffect(() => {
    if (!seen || reduce || touched.current) return
    anims.current = [animate(spinY, [0, -42, 0], { duration: 1.9, ease: 'easeInOut', delay: 0.5 })]
    return () => stopAll()
  }, [seen, reduce, spinY])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    // Links on the card (the back's GitHub/LinkedIn) are followed, not turned into a flip.
    if ((e.target as HTMLElement).closest('a')) return
    touched.current = true
    stopAll()
    leanX.set(0)
    leanY.set(0)
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      startY: spinY.get(),
      startX: spinX.get(),
      moved: false,
      samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }],
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // pointer already gone (e.g. a synthetic event); dragging still works without capture
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) {
      // Hovering with a mouse: lean toward the cursor.
      if (e.pointerType !== 'mouse' || reduce || !stageRef.current) return
      const r = stageRef.current.getBoundingClientRect()
      const px = ((e.clientX - r.left) / r.width) * 2 - 1
      const py = ((e.clientY - r.top) / r.height) * 2 - 1
      leanY.set(px * HOVER_TILT.y)
      leanX.set(-py * HOVER_TILT.x)
      return
    }
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < CLICK_SLOP_PX) return
    d.moved = true
    spinY.set(d.startY + dx * DRAG_DEG_PER_PX)
    spinX.set(clamp(d.startX - dy * DRAG_DEG_PER_PX * 0.7, -MAX_TILT_X, MAX_TILT_X))
    d.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
    if (d.samples.length > 6) d.samples.shift()
  }

  const endDrag = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    if (!d.moved) {
      if (!cancelled) flip(1)
      return
    }
    // Release velocity from the last ~100ms of movement, in degrees per second.
    const recent = d.samples.filter((s) => e.timeStamp - s.t < 100)
    let vy = 0
    let vx = 0
    if (recent.length >= 2) {
      const a = recent[0]
      const b = recent[recent.length - 1]
      const dt = Math.max(b.t - a.t, 1) / 1000
      vy = ((b.x - a.x) / dt) * DRAG_DEG_PER_PX
      vx = (-(b.y - a.y) / dt) * DRAG_DEG_PER_PX * 0.7
    }
    settle(clamp(vy, -1800, 1800), clamp(vx, -600, 600))
  }

  const onPointerLeave = () => {
    if (drag.current) return
    leanX.set(0)
    leanY.set(0)
  }

  return (
    // On xl the caption hangs below the figure, so the figure is exactly the card's height and
    // lines up with the bio box beside it.
    <figure className={cn('relative m-0 self-center', className)}>
      <div
        ref={stageRef}
        className="@container relative select-none touch-pan-y cursor-grab active:cursor-grabbing"
        style={{ perspective: flat ? 'none' : '80rem' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
        onPointerLeave={onPointerLeave}
      >
        {/* Ground shadow: tightens as the card floats up */}
        <div
          aria-hidden
          className="pcard-ground pointer-events-none absolute inset-x-[12%] -bottom-[9%] h-[14%] rounded-[50%]"
          style={{ animationPlayState: visible ? 'running' : 'paused' }}
        />
        <div className="pcard-float transform-3d" style={{ animationPlayState: visible ? 'running' : 'paused' }}>
          <motion.div className="relative aspect-[1.6] transform-3d" style={{ rotateX, rotateY }}>
            {/* Card thickness: slices between the faces, seen only edge-on */}
            {Array.from({ length: EDGE_SLICES }, (_, i) => (
              <div
                key={i}
                aria-hidden
                className="absolute inset-0 rounded-[4.5cqw] bg-(--pcard-edge)"
                style={{ transform: `translateZ(${(i / (EDGE_SLICES - 1) - 0.5) * THICKNESS_REM}rem)` }}
              />
            ))}

            <Face side="front" hidden={back} sheen={sheenPos}>
              <Front />
            </Face>
            <Face side="back" hidden={!back} sheen={sheenPos}>
              <Back />
            </Face>
          </motion.div>
        </div>
      </div>

      <figcaption className="mt-10 xl:mt-0 xl:absolute xl:inset-x-0 xl:top-full xl:pt-8 flex items-center justify-center gap-3 text-xs text-fg-3">
        <span>Drag to turn · tap to flip</span>
        <span aria-hidden className="h-3 w-px bg-line" />
        <button
          type="button"
          onClick={() => flip(1)}
          aria-label={back ? 'Show the front of the card' : 'Show the back of the card'}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-fg-2 hover:text-accent-fg hover:bg-accent-tint transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-accent"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden />
          Flip
        </button>
      </figcaption>
    </figure>
  )
}

function Face({
  side,
  hidden,
  sheen,
  children,
}: {
  side: 'front' | 'back'
  hidden: boolean
  sheen: MotionValue<string>
  children: ReactNode
}) {
  const z = `translateZ(${THICKNESS_REM / 2 + 0.01}rem)`
  return (
    // `inert` keeps the face that is turned away out of the tab order and the accessibility tree.
    <div
      inert={hidden}
      className="absolute inset-0 transform-3d backface-hidden"
      style={{ transform: side === 'back' ? `rotateY(180deg) ${z}` : z }}
    >
      <div className="pcard-stock absolute inset-0 rounded-[4.5cqw] overflow-hidden backface-hidden">{children}</div>
      {/* Light catching the laminate */}
      <motion.div
        aria-hidden
        className="pcard-sheen pointer-events-none absolute inset-0 rounded-[4.5cqw] backface-hidden"
        style={{ backgroundPosition: sheen, transform: 'translateZ(0.02rem)' }}
      />
    </div>
  )
}

/*
 * Both faces are laid out on a 640 × 400 design grid. Sizes are in cqw (the stage is a size
 * container), so 1px of the design is 1/6.4 cqw: 36px → 5.625cqw.
 */

const PROFILE: { icon: LucideIcon; title: string; detail?: string }[] = [
  { icon: Briefcase, title: 'Graduate Research Assistant', detail: 'Computer Engineering Group' },
  { icon: GraduationCap, title: 'M.Sc. Computer Engineering', detail: 'Paderborn University · Embedded Systems' },
  { icon: MapPin, title: 'Paderborn, Germany' },
]

function Front() {
  return (
    <>
      <div className="absolute inset-y-0 right-0 w-[36.875cqw]">
        <Image
          src="/images/card/portrait.jpg"
          alt="Parsa Rostamzadeh"
          fill
          sizes="(min-width: 768px) 14rem, 36vw"
          quality={90}
          draggable={false}
          className="object-cover object-[60%_50%]"
        />
      </div>

      <div className="absolute left-[5.625cqw] top-[5.3cqw] bottom-[5.3cqw] w-[53.125cqw] flex flex-col justify-between">
        <p className="font-mono text-[1.8cqw] tracking-[0.1em] text-(--pcard-muted)">PROFILE · SHEET 1/2</p>

        <div>
          <p className="font-heading font-bold text-[6.56cqw] leading-none tracking-tight text-(--pcard-ink)">
            Parsa
            <br />
            Rostamzadeh
          </p>
          <div aria-hidden className="mt-[2.5cqw] h-[0.32cqw] w-[5.625cqw] bg-accent" />
        </div>

        <ul className="flex flex-col gap-[2.19cqw]">
          {PROFILE.map(({ icon: Icon, title, detail }) => (
            <li key={title} className="flex items-start gap-[1.875cqw]">
              <Icon aria-hidden strokeWidth={1.8} className="mt-[0.16cqw] h-[2.8cqw] w-[2.8cqw] shrink-0 text-accent" />
              <div>
                <p className="text-[2.34cqw] leading-[3.125cqw] font-medium text-(--pcard-ink)">{title}</p>
                {detail && <p className="text-[2.03cqw] leading-[2.8cqw] text-(--pcard-soft)">{detail}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

/** Hobbies as the pins of a chip: left side pins 1–4 top to bottom, right side 8–5. */
const PINS: { n: number; name: string; signal: string }[] = [
  { n: 1, name: 'COFFEE', signal: 'PWR' },
  { n: 2, name: 'BOOKS', signal: 'IN · Kafka' },
  { n: 3, name: 'FILM', signal: 'IN · Nolan' },
  { n: 4, name: 'POST-ROCK', signal: 'CLK' },
  { n: 8, name: 'BUILD', signal: 'OUT' },
  { n: 7, name: 'LIFT', signal: 'I/O · leg day' },
  { n: 6, name: 'GAMES', signal: 'I/O · TLOU2' },
  { n: 5, name: 'SHADOW', signal: 'GND · Jung' },
]
const PIN_Y = [144, 186, 228, 270]

const pinoutLabel =
  'Pinout of the PR-01 chip: ' +
  [...PINS]
    .sort((a, b) => a.n - b.n)
    .map((p) => `pin ${p.n} ${p.name.toLowerCase()}, ${p.signal}`)
    .join('; ')

function Back() {
  const mono = { fontFamily: 'var(--font-mono, ui-monospace, monospace)' }
  return (
    <>
      <svg
        role="img"
        aria-label={pinoutLabel}
        viewBox="0 0 440 400"
        className="absolute left-0 top-0 h-full w-[68.75cqw]"
      >
        <text x="36" y="41" fontSize="12" letterSpacing="1" style={{ ...mono, fill: 'var(--pcard-muted)' }}>
          PINOUT · OFF THE CLOCK
        </text>

        {/* The chip: pin 1 marker top left */}
        <g strokeWidth="3" strokeLinecap="round" style={{ stroke: 'var(--accent)' }}>
          {PIN_Y.map((y) => (
            <path key={y} d={`M150 ${y}h-18M270 ${y}h18`} />
          ))}
        </g>
        <rect x="150" y="112" width="120" height="190" rx="12" strokeWidth="3" style={{ fill: 'var(--pcard-chip)', stroke: 'var(--accent)' }} />
        <circle cx="168" cy="130" r="4" style={{ fill: 'var(--accent)' }} />
        <text x="210" y="208" textAnchor="middle" className="font-heading" fontWeight="700" fontSize="26" style={{ fill: 'var(--pcard-ink)' }}>
          PR-01
        </text>
        <text x="210" y="228" textAnchor="middle" fontSize="11" style={{ ...mono, fill: 'var(--pcard-muted)' }}>
          hobby I/O
        </text>

        {PINS.map((p, i) => {
          const left = i < 4
          const y = PIN_Y[i % 4]
          return (
            <g key={p.n}>
              <text x={left ? 144 : 276} y={y - 7} textAnchor={left ? 'end' : 'start'} fontSize="11" style={{ ...mono, fill: 'var(--pcard-muted)' }}>
                {p.n}
              </text>
              <text x={left ? 124 : 296} y={y + 5} textAnchor={left ? 'end' : 'start'} className="font-heading" fontWeight="700" fontSize="15" style={{ fill: 'var(--pcard-ink)' }}>
                {p.name}
              </text>
              <text x={left ? 124 : 296} y={y + 19} textAnchor={left ? 'end' : 'start'} fontSize="11" style={{ ...mono, fill: 'var(--accent-fg)' }}>
                {p.signal}
              </text>
            </g>
          )
        })}

        <text x="36" y="362" fontSize="11" style={{ ...mono, fill: 'var(--pcard-muted)' }}>
          while(alive) build();
        </text>
      </svg>

      <div aria-hidden className="absolute left-[68.75cqw] top-[5.625cqw] bottom-[5.625cqw] w-px bg-(--pcard-line)" />

      <div className="absolute left-[73.125cqw] top-[5.625cqw] w-[21.875cqw] flex flex-col gap-[2.19cqw]">
        <div className="rounded-[2.19cqw] bg-(--pcard-qr) p-[1.875cqw] shadow-[inset_0_0_0_1px_var(--pcard-line)]">
          <svg role="img" aria-label="QR code linking to www.p4ros.de" viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} shapeRendering="crispEdges" className="block h-auto w-full">
            <path d={QR_PATH} style={{ fill: 'var(--pcard-qr-ink)' }} />
          </svg>
        </div>
        <p className="text-[2.19cqw] leading-snug text-(--pcard-sub)">
          Scan for the full story
          <br />
          <span className="font-medium text-accent-fg">p4ros.de</span>
        </p>
        <div className="flex flex-col items-start gap-[0.94cqw] font-mono text-[1.8cqw] text-(--pcard-muted)">
          <a href="https://github.com/P4R0S" target="_blank" rel="noopener noreferrer" className="hover:text-accent-fg transition-colors focus-visible:outline-2 focus-visible:outline-accent">
            gh/P4R0S
          </a>
          <a href="https://linkedin.com/in/parsa-rostamzadeh" target="_blank" rel="noopener noreferrer" className="hover:text-accent-fg transition-colors focus-visible:outline-2 focus-visible:outline-accent">
            in/parsa-rostamzadeh
          </a>
        </div>
      </div>
    </>
  )
}
