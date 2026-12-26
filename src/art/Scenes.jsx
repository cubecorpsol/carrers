// Original drawings for the "Why join us" cards and the small icons.
const Sky = ({ id, children }) => (
  <svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eaf1f8" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
      <linearGradient id={`${id}-o`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fdc65a" /><stop offset="1" stopColor="#fff3dc" /></linearGradient>
    </defs>
    <rect width="480" height="270" fill={`url(#${id}-s)`} />
    {children}
  </svg>
)

// A conveyor feeding a stockpile at sunrise
export const PlantScene = () => (
  <Sky id="p1">
    <circle cx="318" cy="122" r="78" fill="url(#p1-o)" />
    <path d="M0 196 q70 -40 140 -18 t150 -6 t190 8 v90 H0 z" fill="#dbe6f0" />
    <path d="M232 226 L330 84 L428 226 z" fill="#7f95aa" /><path d="M330 84 L428 226 H352 z" fill="#5f778f" />
    <path d="M60 206 L322 74" stroke="#12324d" strokeWidth="13" /><path d="M60 206 L322 74" stroke="#fdb913" strokeWidth="3" strokeDasharray="9 9" />
    <path d="M120 180 v46 M190 144 v82 M250 114 v112 M120 226 L190 144 M190 226 L250 114" stroke="#12324d" strokeWidth="4" fill="none" />
    <path d="M36 158 h56 v68 h-56 z" fill="#f58220" /><path d="M28 158 l36 -24 l36 24 z" fill="#c9600c" /><path d="M54 190 h20 v36 h-20 z" fill="#0a2238" />
    <path d="M0 226 h480 v6 H0 z" fill="#0a2238" />
  </Sky>
)

// A site drawing with a gear and a set square
export const DrawingScene = () => (
  <Sky id="p2">
    <circle cx="240" cy="126" r="96" fill="url(#p2-o)" />
    <g transform="rotate(-5 240 140)">
      <rect x="94" y="62" width="292" height="160" rx="6" fill="#12324d" />
      <path d="M94 102 H386 M94 142 H386 M94 182 H386 M142 62 V222 M190 62 V222 M238 62 V222 M286 62 V222 M334 62 V222" stroke="#2b5172" strokeWidth="1.500" />
      <path d="M126 196 V122 L176 92 L226 122 V196 z M150 196 v-36 h26 v36 M192 142 h20 v18 h-20 z" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
      <path d="M126 210 H226 M126 205 v10 M226 205 v10" stroke="#fdb913" strokeWidth="3" />
    </g>
    <g transform="translate(316 132)">
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x="-9" y="-54" width="18" height="24" rx="3" fill="#f58220" transform={`rotate(${i * 45})`} />)}
      <circle r="40" fill="#f58220" /><circle r="17" fill="#12324d" />
    </g>
    <path d="M52 236 L52 140 L158 236 z M76 214 V188 L105 214 z" fill="#fdb913" fillRule="evenodd" />
  </Sky>
)

// Solid blocks stacked as steps, with a young plant on top
export const GrowScene = () => (
  <Sky id="p3">
    <circle cx="352" cy="96" r="72" fill="url(#p3-o)" />
    <path d="M0 206 q90 -34 180 -12 t300 -14 v90 H0 z" fill="#dbe6f0" />
    {[[70, 1], [146, 2], [222, 3], [298, 4]].map(([x, n]) => Array.from({ length: n }, (_, i) => (
      <g key={`${x}${i}`} transform={`translate(${x} ${226 - (i + 1) * 31})`}><rect width="74" height="29" fill={(i + n) % 2 ? '#8ea3b6' : '#a7b8c8'} /><rect width="74" height="6" fill="#c5d1dc" /></g>
    )))}
    <path d="M335 102 V58" stroke="#3f7a3a" strokeWidth="6" strokeLinecap="round" />
    <path d="M335 78 q-34 2 -38 -28 q34 -2 38 28 z M335 66 q2 -34 36 -36 q0 34 -36 36 z" fill="#5a9d4e" />
    <path d="M84 180 Q220 150 290 72" fill="none" stroke="#f58220" strokeWidth="4" strokeDasharray="3 10" strokeLinecap="round" />
    <path d="M0 226 h480 v6 H0 z" fill="#0a2238" />
  </Sky>
)

const PATHS = {
  form: 'M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h7',
  search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13z M15.500 15.500 21 21 M8 10.500l2 2 3.500-3.500',
  talk: 'M3 5h12v8H8l-3 3v-3H3z M17 9h4v8h-2v3l-3-3h-6',
  offer: 'M4 7h16v12H4z M9 7V4h6v3 M4 12h16 M11 12v2h2v-2',
}
Object.assign(PATHS, {
  calendar: 'M4 5.500h16V20H4z M4 9.500h16 M8 3.500v4 M16 3.500v4 M8 13h.01 M12 13h.01 M16 13h.01 M8 16.500h.01 M12 16.500h.01 M16 16.500h.01',
  hill: 'M2.500 19.500 9.500 6l4 7.500 2-3.500 6 9.500z M7.300 10.300l2.200 1.700 1.900-1.500',
  rocks: 'M8 11.500 9.500 7l4-1.500L16.500 8l-.7 3.500z M2.500 18.500 4 13.500l4-2 3.500 3-.5 4.500H4z M12.500 19l.5-4.500 3-3h3l2.500 4-1.500 3.500z',
  plant: 'M3 20V11.500l5 3v-3l5 3V11h1.500L15.500 4h3L20 20z M7 17.500h.01 M11 17.500h.01 M15.500 17.500h.01',
})
export const Icon = ({ name }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={PATHS[name]} /></svg>

export const Mark = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#fdb913" d="M0 0h100v100H0z" /><path fill="#f9a11b" d="M0 0h20l50 50-50 50H0z" /><path fill="#fbe370" d="M100 0H81L31 50l50 50h19z" /><path fill="#fdb913" d="M20 0h61L50 31zM20 100h61L50 69z" /><path fill="#fff" d="m50 31 19 19-19 19-19-19z" /></svg>
)
