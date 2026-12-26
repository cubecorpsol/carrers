// Original flat drawings. Each figure stands on (0, 0) and is about 440 units tall.
const INK = '#2b2730'
const SKIN = { a: ['#c98a5e', '#b67748'], b: ['#e0a77c', '#cd9064'], c: ['#a96b43', '#935831'] }

function Legs({ color, shade, shoe = INK, gap = 5 }) {
  return (
    <g>
      <path d="M-42 -212 h84 l-1 44 h-82 z" fill={color} />
      <path d={`M-42 -206 L-38 -14 H-${gap} L-2 -176 Z`} fill={color} />
      <path d={`M42 -206 L38 -14 H${gap} L2 -176 Z`} fill={shade} />
      <path d={`M-${gap} -16 h-36 q-14 4 -16 16 h52 z`} fill={shoe} />
      <path d={`M${gap} -16 h36 q14 4 16 16 h-52 z`} fill={shoe} />
    </g>
  )
}

function Face({ s, glasses, moustache, lips }) {
  const [skin, dark] = SKIN[s]
  return (
    <g>
      <path d="M-12 -350 h24 v26 q-12 14 -24 0 z" fill={dark} />
      <circle cx="-32" cy="-383" r="7" fill={dark} /><circle cx="32" cy="-383" r="7" fill={dark} />
      <path d="M-31 -400 q0 -26 31 -26 t31 26 v18 q0 38 -31 42 q-31 -4 -31 -42 z" fill={skin} />
      <path d="M-19 -396 q7 -5 13 -1 M6 -397 q7 -4 13 1" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="-12" cy="-385" r="3.4" fill={INK} /><circle cx="12" cy="-385" r="3.4" fill={INK} />
      <path d="M0 -382 q5 8 -1 10" stroke={dark} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {moustache && <path d="M-13 -364 q6 -8 13 -4 q7 -4 13 4 q-7 3 -13 0 q-6 3 -13 0 z" fill={INK} />}
      <path d={lips ? 'M-10 -361 q10 11 20 0 q-10 3 -20 0 z' : 'M-9 -359 q9 8 18 0'} stroke={lips ? 'none' : '#6d2f1c'} strokeWidth="3" fill={lips ? '#a83e3a' : 'none'} strokeLinecap="round" />
      {glasses && <g fill="none" stroke={INK} strokeWidth="2.6"><rect x="-23" y="-394" width="19" height="16" rx="6" /><rect x="4" y="-394" width="19" height="16" rx="6" /><path d="M-4 -388 h8" /></g>}
    </g>
  )
}

const Torso = ({ color }) => <path d="M-58 -300 q2 -22 24 -26 l20 -6 q14 12 28 0 l20 6 q22 4 24 26 l-10 62 v44 q-48 12 -96 0 v-44 z" fill={color} />

// An arm is a thick line through shoulder, elbow and wrist, then a hand.
function Arm({ d, hand, color, s, w = 25 }) {
  return <g><path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx={hand[0]} cy={hand[1]} r="12.5" fill={SKIN[s][0]} /></g>
}

function Helmet({ color, shade }) {
  return (
    <g>
      <path d="M-37 -402 q0 -44 37 -44 t37 44 z" fill={color} />
      <path d="M-8 -446 h16 v44 h-16 z" fill={shade} />
      <path d="M-44 -404 q44 -10 88 0 q4 8 -4 9 q-40 -8 -80 0 q-8 -1 -4 -9 z" fill={shade} />
    </g>
  )
}

function Vest({ color }) {
  return (
    <g>
      <path d="M-45 -322 l14 -6 l22 62 v80 q-22 0 -40 -5 v-46 l-9 -54 q0 -24 13 -31 z" fill={color} />
      <path d="M45 -322 l-14 -6 l-22 62 v80 q22 0 40 -5 v-46 l9 -54 q0 -24 -13 -31 z" fill={color} />
      <path d="M-49 -232 h40 v13 h-40 z M9 -232 h40 v13 h-40 z" fill="#f6f1d4" />
      <path d="M-40 -324 l9 -3 l5 95 h-9 z M40 -324 l-9 -3 l-5 95 h9 z" fill="#f6f1d4" />
    </g>
  )
}

export function CivilMan() {
  return (
    <g>
      <Legs color="#4a5568" shade="#3d4759" shoe="#8a5a2b" />
      <Arm s="a" color="#5b7ea4" d="M50 -306 L72 -252 L40 -214" hand={[34, -211]} />
      <Torso color="#6f93b8" />
      <path d="M-15 -332 l15 18 l15 -18 l6 4 l-21 30 l-21 -30 z" fill="#5b7ea4" />
      <Vest color="#f0722c" />
      <Face s="a" moustache />
      <path d="M-33 -394 v-10 h7 l-2 14 z M33 -394 v-10 h-7 l2 14 z" fill={INK} />
      <Helmet color="#fdb913" shade="#e79f06" />
      <g transform="rotate(-10 0 -222)"><rect x="-66" y="-232" width="124" height="21" rx="10" fill="#fff" stroke="#c9d3df" strokeWidth="2" /><circle cx="58" cy="-221.500" r="10" fill="#dfe7f0" /><path d="M-40 -222 h70" stroke="#9fb6cf" strokeWidth="2.500" strokeDasharray="10 6" /></g>
      <Arm s="a" color="#6f93b8" d="M-50 -306 L-74 -252 L-40 -212" hand={[-32, -210]} />
    </g>
  )
}

export function CivilWoman() {
  return (
    <g>
      <path d="M26 -392 q26 16 20 60 q-3 30 -12 44 q-10 -6 -6 -28 q4 -40 -10 -62 z" fill="#33211c" />
      <Legs color="#39465c" shade="#2f3a4d" shoe="#8a5a2b" />
      <Arm s="b" color="#e9eef4" d="M50 -306 L84 -330 L104 -376" hand={[106, -384]} w={23} />
      <path d="M106 -392 l4 -18" stroke={SKIN.b[0]} strokeWidth="8" strokeLinecap="round" />
      <Torso color="#f4f7fa" />
      <path d="M-15 -332 l15 18 l15 -18 l6 4 l-21 30 l-21 -30 z" fill="#d5dee8" />
      <Vest color="#b9cf2d" />
      <Face s="b" lips />
      <path d="M-34 -388 v-18 h11 q-3 12 -11 18 z M34 -388 v-18 h-11 q3 12 11 18 z" fill="#33211c" />
      <Helmet color="#ffffff" shade="#dde4ec" />
      <rect x="-42" y="-262" width="62" height="78" rx="5" fill="#8f5f34" /><rect x="-37" y="-254" width="52" height="65" fill="#fff" /><path d="M-22 -266 h22 v9 h-22 z" fill="#b8c2cd" />
      <path d="M-29 -240 h36 M-29 -229 h36 M-29 -218 h24" stroke="#a9b7c6" strokeWidth="3.500" />
      <Arm s="b" color="#f4f7fa" d="M-50 -306 L-72 -250 L-42 -218" hand={[-36, -216]} w={23} />
    </g>
  )
}

export function Manager() {
  return (
    <g>
      <circle cx="0" cy="-436" r="19" fill="#2a1a18" />
      <Legs color="#2f3440" shade="#272b35" />
      <Arm s="c" color="#0f5e63" d="M50 -306 L74 -254 L46 -228" hand={[38, -226]} w={24} />
      <path d="M-14 -334 h28 l10 150 h-48 z" fill="#fff4d6" />
      <path d="M-34 -327 l18 -6 l12 80 l-6 74 q-24 2 -40 -4 v-52 l-9 -62 q2 -24 25 -30 z M34 -327 l-18 -6 l-12 80 l6 74 q24 2 40 -4 v-52 l9 -62 q-2 -24 -25 -30 z" fill="#14787e" />
      <path d="M-34 -327 l18 -6 l12 80 l-20 -32 l6 -6 z M34 -327 l-18 -6 l-12 80 l20 -32 l-6 -6 z" fill="#0f5e63" />
      <Face s="c" lips />
      <path d="M-34 -384 q-8 -48 34 -48 t34 48 q-3 -26 -24 -32 q-24 14 -44 32 z" fill="#2a1a18" />
      <circle cx="0" cy="-404" r="2.600" fill="#a83e3a" />
      <circle cx="-32" cy="-373" r="3" fill="#fdb913" /><circle cx="32" cy="-373" r="3" fill="#fdb913" />
      <rect x="-32" y="-262" width="76" height="54" rx="5" fill={INK} /><rect x="-27" y="-257" width="66" height="44" fill="#fff" />
      <path d="M-18 -218 v-12 h10 v12 z M-2 -218 v-21 h10 v21 z M14 -218 v-30 h10 v30 z" fill="#f9a11b" />
      <Arm s="c" color="#14787e" d="M-50 -306 L-74 -254 L-42 -224" hand={[-34, -222]} w={24} />
    </g>
  )
}

export function Developer() {
  return (
    <g>
      <path d="M-40 -388 q0 -48 40 -48 t40 48 q4 50 12 84 q-52 22 -104 0 q8 -34 12 -84 z" fill="#3a241d" />
      <Legs color="#46618a" shade="#3b5377" shoe="#f4f4f4" />
      <Arm s="b" color="#d98a12" d="M50 -306 L70 -250 L44 -222" hand={[38, -220]} w={24} />
      <Torso color="#f0a11f" />
      <path d="M-17 -331 q17 22 34 0 l5 2 q-22 32 -44 0 z" fill="#fff" />
      <path d="M-16 -330 q14 46 6 62 M16 -330 q-10 46 -6 62" stroke="#2f5f9e" strokeWidth="4" fill="none" /><rect x="-13" y="-270" width="24" height="17" rx="2" fill="#fff" stroke="#c8d0da" strokeWidth="2" />
      <Face s="b" lips glasses />
      <path d="M-34 -374 q-10 -56 30 -58 q44 -4 38 58 q-4 -28 -14 -38 q-26 6 -40 2 q-12 12 -14 36 z" fill="#3a241d" />
      <path d="M-44 -250 h88 l-6 46 h-76 z" fill="#56606e" /><path d="M-44 -250 h88 l-6 46 h-76 z" fill="none" stroke="#434c58" strokeWidth="3" />
      <path d="M-50 -206 h100 v8 q-50 6 -100 0 z" fill="#8c97a5" />
      <path d="M-9 -231 l-8 6 l8 6 M9 -231 l8 6 l-8 6" stroke="#fdb913" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Arm s="b" color="#f0a11f" d="M-50 -306 L-72 -250 L-46 -210" hand={[-40, -204]} w={24} />
    </g>
  )
}

export function Portrait({ who: Who, bg = '#fdb913' }) {
  return (
    <svg viewBox="-90 -470 180 180" aria-hidden="true"><circle cx="0" cy="-380" r="88" fill={bg} /><clipPath id={`clip-${Who.name}`}><path d="M-88 -480 h176 v100 a88 88 0 0 1 -176 0 z" /></clipPath><g clipPath={`url(#clip-${Who.name})`}><Who /></g></svg>
  )
}

export function Team() {
  return (
    <svg className="team" viewBox="0 62 760 520" role="img" aria-label="Illustration of a man and a woman in civil engineering helmets, a woman manager and a woman IT professional in front of a sand plant">
      <path d="M0 62 h760 v480 h-760 z" fill="#fff3c4" />
      <path d="M484 62 h134 l142 240 l-142 240 h-134 l142 -240 z" fill="#fdb913" />
      {/* plant: silo, sheds, conveyor and stockpiles */}
      <g fill="#dccb8c">
        <path d="M70 330 h74 v210 h-74 z M64 318 l43 -30 l43 30 v12 h-86 z" />
        <path d="M430 392 h120 v148 h-120 z M420 392 l70 -44 l70 44 z" />
      </g>
      <path d="M150 340 L430 210" stroke="#cbb66b" strokeWidth="15" /><path d="M150 340 L430 210" stroke="#fff3c4" strokeWidth="3" strokeDasharray="10 12" />
      <path d="M220 312 v228 M330 262 v278 M400 226 v314" stroke="#cbb66b" strokeWidth="7" />
      <path d="M330 540 q70 -170 108 -326 q50 170 122 326 z" fill="#c4b173" opacity=".55" />
      <path d="M0 540 h760 v42 h-760 z" fill="#e6d79f" /><path d="M0 538 h760 v4 h-760 z" fill="#c4b173" />
      {[[128, CivilMan], [296, CivilWoman], [464, Manager], [632, Developer]].map(([x, Who]) => (
        <g key={x} transform={`translate(${x} 562)`}><ellipse cx="0" cy="0" rx="72" ry="7" fill="#231f20" opacity=".2" /><Who /></g>
      ))}
    </svg>
  )
}
