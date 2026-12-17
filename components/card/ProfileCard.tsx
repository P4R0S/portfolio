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
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'framer-motion'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { RotateCw } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/utils'
import { stickerLayout } from './Stickers'

/*
 * A two-sided profile card floating in 3D. Front: who I am professionally. Back: a sticker
 * collage of who I am otherwise. Drag to turn it (with momentum, it settles on the nearest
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
        style={{ perspective: '80rem' }}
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
  // Light catching the laminate. On the back it sits under the stickers (they are on top of it).
  const gloss = (
    <motion.div
      aria-hidden
      className="pcard-sheen pointer-events-none absolute inset-0 rounded-[4.5cqw] backface-hidden"
      style={{ backgroundPosition: sheen, transform: 'translateZ(0.02rem)' }}
    />
  )
  return (
    <div
      aria-hidden={hidden}
      className="absolute inset-0 transform-3d backface-hidden"
      style={{ transform: side === 'back' ? `rotateY(180deg) ${z}` : z }}
    >
      {/* Card stock with the trace pattern */}
      <div className="pcard-stock absolute inset-0 rounded-[4.5cqw] overflow-hidden backface-hidden">
        <TracePattern mirrored={side === 'back'} />
      </div>
      {side === 'back' && gloss}
      {children}
      {side === 'front' && gloss}
    </div>
  )
}

/** Fine PCB traces with a few solder pads, mostly along the top and bottom edges. */
const TRACES = [
  'M48-2v6l5 5h18',
  'M96-2v8l6 6h22',
  'M-2 84H22l8 8H64',
  'M-2 90H16l8 8v4',
  'M74 102v-6l6-6h38l6 6h38',
  'M138-2v18l8 8h16',
]
const PADS: [number, number, boolean][] = [
  [72, 11, true],
  [124, 12, false],
  [64, 92, true],
  [118, 90, false],
  [162, 24, false],
]

function TracePattern({ mirrored }: { mirrored: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMid slice"
      className={cn('absolute inset-0 h-full w-full', mirrored && '-scale-x-100')}
    >
      <g fill="none" strokeWidth="0.55" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--pcard-trace)' }}>
        {TRACES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {PADS.map(([x, y, signal]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="1.1"
          strokeWidth="0.55"
          style={{ fill: 'var(--pcard-stock-solid)', stroke: signal ? 'var(--pcard-pad)' : 'var(--pcard-trace)' }}
        />
      ))}
    </svg>
  )
}

function Front() {
  return (
    <div className="absolute inset-0 transform-3d">
      <div
        className="absolute left-[6.5cqw] top-[6cqw] bottom-[6cqw] w-[56cqw] flex flex-col backface-hidden"
        style={{ transform: 'translateZ(0.01rem)' }}
      >
        <div className="flex items-center gap-[1.6cqw]">
          <Logo decorative className="h-[6.4cqw] w-[6.4cqw]" />
          <span className="font-mono text-[2.3cqw] tracking-wider text-(--pcard-muted)">p4ros.de</span>
        </div>
        <div className="my-auto">
          <p className="font-heading font-bold text-[8.2cqw] leading-[0.95] tracking-tight text-(--pcard-ink)">
            Parsa
            <br />
            Rostamzadeh
          </p>
          <p className="mt-[2.6cqw] text-[3.1cqw] leading-snug text-(--pcard-sub)">
            M.Sc. Computer Engineering
            <br />
            Research Assistant
          </p>
        </div>
        <p className="flex items-center gap-[1.6cqw] text-[3.1cqw] font-medium text-accent-fg">
          <span aria-hidden className="h-px w-[4cqw] bg-accent" />
          Paderborn University
        </p>
      </div>

      <div
        className="absolute right-[2.2cqw] top-[2.2cqw] bottom-[2.2cqw] w-[32cqw] overflow-hidden rounded-[3.2cqw] border border-(--pcard-line) backface-hidden"
        style={{ transform: 'translateZ(0.01rem)' }}
      >
        <Image
          src="/images/card/portrait.jpg"
          alt="Parsa Rostamzadeh by the sea"
          fill
          sizes="(min-width: 768px) 16rem, 34vw"
          draggable={false}
          className="object-cover"
        />
      </div>
    </div>
  )
}

function Back() {
  return (
    <div className="absolute inset-0 transform-3d">
      {stickerLayout.map(({ id, Sticker, left, top, width, rotate, depth }) => (
        <div
          key={id}
          className="pcard-sticker absolute backface-hidden"
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: `${width}%`,
            transform: `translateZ(${depth}rem) rotate(${rotate}deg)`,
          }}
        >
          <Sticker />
        </div>
      ))}
    </div>
  )
}
