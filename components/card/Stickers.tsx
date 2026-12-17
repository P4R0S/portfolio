import type { CSSProperties, ReactNode } from 'react'

/*
 * Vector stickers for the back of the profile card (ProfileCard.tsx). Each one is a die-cut
 * vinyl sticker: a white backing (`paper`) under the artwork. Like the CV sheet, they look the
 * same in both themes, so their colors are the fixed `--stk-*` tokens in app/globals.css.
 */

const fill = (c: string): CSSProperties => ({ fill: `var(--stk-${c})` })
const stroke = (c: string, width: number): CSSProperties => ({
  stroke: `var(--stk-${c})`,
  strokeWidth: width,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
})

/** The white die-cut margin: the shape drawn with a thick white outline under the artwork. */
function DieCut({ d, width = 7 }: { d: string; width?: number }) {
  return <path d={d} style={{ ...fill('paper'), ...stroke('paper', width) }} />
}

function Svg({ viewBox, label, children }: { viewBox: string; label: string; children: ReactNode }) {
  return (
    <svg viewBox={viewBox} role="img" aria-label={label} className="block w-full h-auto overflow-visible">
      {children}
    </svg>
  )
}

const r1 = (n: number) => Math.round(n * 10) / 10

/** A closed path through points on a circle whose radius is modulated by `wave(angle)`. */
function radialPath(cx: number, cy: number, radius: (a: number) => number, steps = 180) {
  const pts = Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2
    const r = radius(a)
    return `${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`
  })
  return `M${pts.join('L')}Z`
}

function starPath(cx: number, cy: number, spikes: number, outer: number, inner: number, turn = 0) {
  const pts = Array.from({ length: spikes * 2 }, (_, i) => {
    const a = (i / (spikes * 2)) * Math.PI * 2 + turn
    const r = i % 2 === 0 ? outer : inner
    return `${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`
  })
  return `M${pts.join('L')}Z`
}

/** Four-pointed sparkle centred on (x, y). */
const sparkle = (x: number, y: number, s: number) =>
  `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`

export function CoffeeSticker() {
  const badge = radialPath(50, 50, (a) => 44 + 2.4 * Math.cos(a * 18))
  return (
    <Svg viewBox="0 0 100 100" label="Sticker: Coffee first">
      <DieCut d={badge} width={8} />
      <path d={badge} style={fill('cream')} />
      {/* steam */}
      <path d="M43 30c-3-4 3-6 0-10M51 30c-3-4 3-6 0-10" fill="none" style={stroke('ink', 1.8)} />
      {/* saucer, cup, handle */}
      <ellipse cx="49" cy="61" rx="22" ry="4.6" style={{ ...fill('paper'), ...stroke('ink', 1.8) }} />
      <path d="M62 43.5a5.2 5.2 0 1 1 0 10" fill="none" style={stroke('ink', 2)} />
      <path d="M33 37h31v9a15.5 15.5 0 0 1-31 0z" style={{ ...fill('paper'), ...stroke('ink', 2) }} />
      <ellipse cx="48.5" cy="37.5" rx="14.2" ry="3" style={fill('coffee')} />
      <path d="M46.6 36.6c0-1.2 1.9-1.2 1.9 0 0-1.2 1.9-1.2 1.9 0 0 1-1.9 2-1.9 2s-1.9-1-1.9-2z" style={fill('cream')} />
      <path d="M41 49.5h15" fill="none" style={stroke('ember', 1.8)} />
      <defs>
        <path id="stk-coffee-arc" d="M17 56a33 33 0 0 0 66 0" />
      </defs>
      <text className="font-heading" fontWeight="700" fontSize="9.6" letterSpacing="0.4" style={fill('ink')}>
        <textPath href="#stk-coffee-arc" startOffset="50%" textAnchor="middle">
          COFFEE FIRST
        </textPath>
      </text>
    </Svg>
  )
}

export function ShadowSticker() {
  const arch = 'M8 97V41a32 32 0 0 1 64 0v56z'
  const rays = Array.from({ length: 7 }, (_, i) => {
    const a = ((105 + i * 25) * Math.PI) / 180
    return `M${r1(40 + 14 * Math.cos(a))} ${r1(41 - 14 * Math.sin(a))}L${r1(40 + 18 * Math.cos(a))} ${r1(41 - 18 * Math.sin(a))}`
  }).join('')
  return (
    <Svg viewBox="0 0 80 100" label="Sticker: Meet your shadow, C.G. Jung">
      <DieCut d={arch} width={8} />
      <path d={arch} style={fill('night')} />
      <path d="M13.5 92V41a26.5 26.5 0 0 1 53 0v51z" fill="none" style={stroke('gold', 0.9)} />
      <path d={rays} fill="none" style={stroke('gold', 1.3)} />
      <circle cx="40" cy="41" r="10.5" fill="none" style={stroke('gold', 1.1)} />
      <path d="M40 30.5a10.5 10.5 0 0 0 0 21z" style={fill('gold')} />
      <path d="M43 31.2a10.5 10.5 0 0 1 0 19.6 8.6 8.6 0 0 0 0-19.6z" style={fill('gold')} />
      <path d={sparkle(20, 30, 2.4) + sparkle(60, 29, 2) + sparkle(20, 62, 1.8) + sparkle(61, 60, 2.4)} style={fill('gold')} />
      <g textAnchor="middle" style={fill('gold')} fontFamily="Georgia, 'Times New Roman', serif">
        <text x="40" y="71" fontSize="6.6" letterSpacing="0.9">MEET YOUR</text>
        <text x="40" y="81.5" fontSize="10" fontWeight="700" letterSpacing="0.8">SHADOW</text>
        <text x="40" y="89" fontSize="4.6" fontStyle="italic">— C.G. Jung</text>
      </g>
    </Svg>
  )
}

export function LiftSticker() {
  const disc = radialPath(50, 50, () => 45)
  return (
    <Svg viewBox="0 0 100 100" label="Sticker: Lift. Code. Repeat.">
      <DieCut d={disc} width={8} />
      <path d={disc} style={fill('ember')} />
      <g transform="rotate(-18 50 35)" style={fill('paper')}>
        <rect x="24" y="33" width="52" height="4.4" rx="2.2" />
        <rect x="20" y="24" width="6" height="22" rx="2" />
        <rect x="27" y="27" width="4.6" height="16" rx="1.8" />
        <rect x="74" y="24" width="6" height="22" rx="2" />
        <rect x="68.4" y="27" width="4.6" height="16" rx="1.8" />
      </g>
      <g transform="rotate(-10 50 66)" textAnchor="middle" className="font-heading" fontWeight="700">
        <text x="50" y="64" fontSize="12" style={fill('ink')}>LIFT. CODE.</text>
        <text x="50" y="77" fontSize="12" style={fill('paper')}>REPEAT.</text>
      </g>
    </Svg>
  )
}

const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']

export function PlayerSticker() {
  const box = 'M4 4h52v56H4z'
  return (
    <Svg viewBox="0 0 60 64" label="Sticker: Player 1">
      <DieCut d={box} width={6} />
      <rect x="7" y="7" width="46" height="50" rx="1.5" style={fill('ink')} />
      <rect x="8.6" y="8.6" width="42.8" height="46.8" fill="none" strokeDasharray="1.4 1.4" style={stroke('paper', 0.6)} />
      <g transform="translate(19.5 13)">
        {HEART.flatMap((row, y) =>
          [...row].map((c, x) =>
            c === 'X' ? (
              <rect key={`${x}-${y}`} x={x * 3} y={y * 3} width="3.05" height="3.05" style={fill(x === 1 && y === 1 ? 'paper' : 'red')} />
            ) : null
          )
        )}
      </g>
      <text x="30" y="40" textAnchor="middle" fontFamily="ui-monospace, monospace" fontWeight="700" fontSize="6.4" style={fill('gold')}>
        PLAYER 1
      </text>
      <text x="11" y="50" fontFamily="ui-monospace, monospace" fontWeight="700" fontSize="3.4" style={fill('paper')}>
        HP
      </text>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={17 + i * 4.2} y="46.6" width="3.4" height="3.6" style={fill(i < 6 ? 'green' : 'dim')} />
      ))}
    </Svg>
  )
}

const FPGA_CELLS = ['abac', 'cbab', 'bacb', 'acba']

export function FpgaSticker() {
  const disc = radialPath(40, 40, () => 36)
  const cell = { a: 'gold', b: 'ember', c: 'sky' } as const
  return (
    <Svg viewBox="0 0 80 80" label="Sticker: FPGA, reconfigure yourself">
      <DieCut d={disc} width={7} />
      <path d={disc} style={fill('sky')} />
      <path d="M27 14v3M33 14v3M39 14v3M45 14v3M51 14v3M27 47v3M33 47v3M39 47v3M45 47v3M51 47v3" fill="none" style={stroke('navy', 1.4)} />
      <rect x="23" y="16.5" width="32" height="31" rx="3" style={fill('navy')} />
      {FPGA_CELLS.flatMap((row, y) =>
        [...row].map((k, x) => (
          <rect key={`${x}-${y}`} x={26.5 + x * 6.6} y={20 + y * 6.4} width="5" height="4.8" rx="0.8" style={fill(cell[k as keyof typeof cell])} />
        ))
      )}
      <text x="40" y="59.5" textAnchor="middle" className="font-heading" fontWeight="700" fontSize="9" style={fill('navy')}>
        FPGA
      </text>
      <text x="40" y="66" textAnchor="middle" fontSize="3.9" style={fill('navy')}>
        reconfigure yourself
      </text>
    </Svg>
  )
}

export function CassetteSticker() {
  const body = 'M8 4h104a8 8 0 0 1 8 8v58a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z'
  return (
    <Svg viewBox="-4 0 128 82" label="Sticker: Wait for the crescendo, a post-rock cassette">
      <DieCut d={body} width={7} />
      <path d={body} style={fill('ink')} />
      <rect x="9" y="11" width="102" height="44" rx="4" style={fill('cream')} />
      <path d="M13 11h94a4 4 0 0 1 4 4v8H9v-8a4 4 0 0 1 4-4z" style={fill('ember')} />
      <rect x="9" y="23" width="102" height="2.2" style={fill('gold')} />
      <text x="60" y="20" textAnchor="middle" textLength="92" lengthAdjust="spacingAndGlyphs" className="font-heading" fontWeight="700" fontSize="6.2" style={fill('paper')}>
        WAIT FOR THE CRESCENDO
      </text>
      <rect x="30" y="30" width="60" height="15" rx="7.5" style={fill('ink')} />
      {[42, 78].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="37.5" r="5.6" style={fill('paper')} />
          <circle cx={cx} cy="37.5" r="2.6" style={fill('ink')} />
        </g>
      ))}
      <text x="60" y="51.5" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="4.4" style={fill('ink')}>
        side A · post-rock
      </text>
      <path d="M26 78l5-15h58l5 15z" style={fill('dim')} />
      {[38, 50, 70, 82].map((cx) => (
        <circle key={cx} cx={cx} cy="71" r="1.8" style={fill('ink')} />
      ))}
    </Svg>
  )
}

export function LegDaySticker() {
  const burst = starPath(50, 45, 15, 44, 33, -Math.PI / 2)
  return (
    <Svg viewBox="0 0 100 90" label="Sticker: Leg day!">
      <defs>
        <pattern id="stk-halftone" width="3.2" height="3.2" patternUnits="userSpaceOnUse">
          <circle cx="1.6" cy="1.6" r="0.6" style={fill('ember')} opacity="0.35" />
        </pattern>
      </defs>
      <DieCut d={burst} width={8} />
      <path d={burst} style={{ ...fill('yellow'), ...stroke('ink', 1.4) }} />
      <path d={burst} fill="url(#stk-halftone)" />
      <g transform="rotate(-9 50 46) skewX(-8)" textAnchor="middle" className="font-heading" fontWeight="700" fontSize="19" letterSpacing="-0.5">
        <text x="56" y="44" style={{ ...fill('red'), ...stroke('ink', 0.7) }}>LEG</text>
        <text x="58" y="62" style={{ ...fill('red'), ...stroke('ink', 0.7) }}>DAY!</text>
      </g>
    </Svg>
  )
}

export function BuildSticker() {
  const pill = 'M24 4h72a20 20 0 0 1 0 40H24a20 20 0 0 1 0-40z'
  return (
    <Svg viewBox="0 0 120 48" label="Sticker: while(alive) build();">
      <DieCut d={pill} width={7} />
      <path d={pill} style={fill('navy')} />
      <path d="M50 15l-7 6.5 7 6.5M70 15l7 6.5-7 6.5M63 13l-6 17" fill="none" style={stroke('gold', 2.8)} />
      <text x="60" y="38.5" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="6.2" style={fill('paper')}>
        while(alive) build();
      </text>
    </Svg>
  )
}

/**
 * Layout of the stickers on the back of the card, in percent of the card's width/height.
 * `depth` lifts a sticker off the card (rem) so stickers shift against each other as it tilts.
 */
export const stickerLayout = [
  { id: 'coffee', Sticker: CoffeeSticker, left: 3, top: 6, width: 24, rotate: -8, depth: 0.5 },
  { id: 'shadow', Sticker: ShadowSticker, left: 37, top: 4, width: 20, rotate: 3, depth: 0.9 },
  { id: 'lift', Sticker: LiftSticker, left: 71, top: 4, width: 25, rotate: 9, depth: 0.4 },
  { id: 'player', Sticker: PlayerSticker, left: 25, top: 37, width: 13, rotate: -7, depth: 1.1 },
  { id: 'fpga', Sticker: FpgaSticker, left: 61, top: 45, width: 17, rotate: 7, depth: 0.7 },
  { id: 'cassette', Sticker: CassetteSticker, left: 3, top: 63, width: 30, rotate: -12, depth: 0.6 },
  { id: 'legday', Sticker: LegDaySticker, left: 37, top: 55, width: 24, rotate: 5, depth: 1 },
  { id: 'build', Sticker: BuildSticker, left: 66, top: 74, width: 30, rotate: -3, depth: 0.5 },
] as const
