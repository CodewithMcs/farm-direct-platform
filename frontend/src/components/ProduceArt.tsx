import type { ReactNode, SVGProps } from 'react'

/** Original flat illustrations, one per kind of produce, each with its own background tint. */
const leaf = (x: number, y: number, r = 0, s = 1, fill = '#3f8f3a') => (
  <path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 0C4-12 16-16 28-12 24 0 12 6 0 0Z" fill={fill} />
)
const stem = (d: string, w = 4, c = '#4c7a2c') => <path d={d} stroke={c} strokeWidth={w} strokeLinecap="round" fill="none" />
const shine = (d: string) => <path d={d} stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" fill="none" />

const Tomato = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0-20c18-8 32 4 32 20S18 28 0 28-32 16-32 0-18-28 0-20Z" fill="#d93a2b" />
    <path d="M32 0c0 16-14 28-32 28-10 0-20-4-26-11 26 6 48-6 54-28 3 3 4 7 4 11Z" fill="#b32a20" />
    <path d="M0-20c-5-6-12-6-16-3 5 1 7 3 9 7 2 3 4 5 7 6 3-1 5-3 7-6 2-4 4-6 9-7-4-3-11-3-16 3Z" fill="#3f8f3a" />
    {stem('M0-18q0-8 5-12')}{shine('M-20-6q2-7 8-9')}
  </g>
)
const Egg = ({ x, y, r = 0, c = '#d9a878' }: { x: number; y: number; r?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}><path d="M0-22c10 0 16 14 16 24S9 18 0 18-16 12-16 2-10-22 0-22Z" fill={c} />{shine('M-7-8q1-5 4-7')}</g>
)
const Nut = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M-30 0c0-12 10-16 18-13 6 2 10 2 16 0 12-4 26 1 26 13S16 17 4 13c-6-2-10-2-16 0-8 3-18-1-18-13Z" fill="#d5a45f" />
    <path d="M-20-6v12M-10-8v15M8-8v15M19-7v13" stroke="#a87838" strokeWidth="2.5" strokeLinecap="round" />
  </g>
)

const art: Record<string, [string, ReactNode]> = {
  tomato: ['#fbe3d6', <><Tomato x={42} y={72} s={0.9} /><Tomato x={78} y={66} /></>],
  onion: ['#f4e0ea', <>
    {[[40, 76, 0.8], [80, 72, 1]].map(([x, y, s]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M0-38c2 14 32 14 32 38 0 17-15 26-32 26S-32 17-32 0C-32-24-2-24 0-38Z" fill="#a63a6b" />
        <path d="M0-36c-4 16-14 24-14 38 0 10 6 20 14 24M0-36c4 16 14 24 14 38 0 10-6 20-14 24" stroke="#d882a8" strokeWidth="2.5" fill="none" />
        {stem('M0-36q-1-7-5-11M0-36q2-7 6-9', 3, '#b98a4a')}
      </g>
    ))}
  </>],
  potato: ['#f3e7cd', <>
    <path d="M18 74c-4-18 12-28 28-26s28 10 26 26-14 20-28 20-23-6-26-20Z" fill="#b98747" />
    <path d="M52 62c4-20 22-24 38-18s18 22 12 36-20 18-34 14-20-14-16-32Z" fill="#cf9d5a" />
    <g fill="#96682f"><circle cx="72" cy="60" r="2.5" /><circle cx="88" cy="70" r="2.5" /><circle cx="74" cy="82" r="2.5" /><circle cx="34" cy="66" r="2.5" /><circle cx="42" cy="82" r="2.5" /></g>
  </>],
  carrot: ['#fdead2', <>
    {[[-14, 38], [16, 82], [2, 60]].map(([r, x]) => (
      <g key={x} transform={`translate(${x} 48) rotate(${r})`}>
        {leaf(0, 0, -50, 0.9)}{leaf(0, 0, -100, 0.9, '#57a845')}{leaf(0, 0, -76, 1.15)}
        <path d="M-12 2C-6-6 6-6 12 2 12 26 4 48 0 58-4 48-12 26-12 2Z" fill="#ee7d23" />
        <path d="M-10 14h9M2 24h7M-7 34h7" stroke="#c45c10" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    ))}
  </>],
  okra: ['#e6f0d2', <>
    {[[-22, 34, 40], [4, 58, 30], [26, 82, 36]].map(([r, x, y]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d="M-10 0h20c2 24-4 46-10 62C-6 46-12 24-10 0Z" fill="#5f9e3a" /><path d="M0 0v56" stroke="#3f7a26" strokeWidth="3" /><path d="M-5 2q-1 22 3 42" stroke="#8cc460" strokeWidth="2.5" fill="none" />
        <path d="M-12 2q12-12 24 0Z" fill="#3f7a26" />{stem('M0-4v-9', 5, '#3f7a26')}
      </g>
    ))}
  </>],
  brinjal: ['#ebe2f2', <>
    {[[42, 74, 0.85, -14], [78, 68, 1, 12]].map(([x, y, s, r]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s}) rotate(${r})`}>
        <path d="M0-32c12 0 16 8 20 20 8 20 0 40-20 40S-28 8-20-12C-16-24-12-32 0-32Z" fill="#5b2a72" /><path d="M22-4c6 18-4 32-22 32 12-6 20-16 22-32Z" fill="#421c56" />
        <path d="M0-34c-10 0-16 6-17 14 6-2 9 0 11 5 2-4 4-6 6-6s4 2 6 6c2-5 5-7 11-5-1-8-7-14-17-14Z" fill="#4c8a34" />{stem('M0-32q0-9 6-12', 5)}{shine('M-14 0q0-6 3-10')}
      </g>
    ))}
  </>],
  chilli: ['#e3f1d8', <>
    {[[30, 34, 8], [54, 28, -4], [78, 32, -18]].map(([x, y, r]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d="M-9 4C-9-3 9-3 9 4 12 30 10 52-6 66 0 48-8 28-9 4Z" fill="#3f9a35" /><path d="M9 6c3 24 1 46-15 60C4 46 6 26 3 2Z" fill="#2d7527" />
        <path d="M-10 4q10-10 20 0Z" fill="#7a9a3a" />{stem('M0-2q0-8 6-12', 4, '#7a9a3a')}
      </g>
    ))}
  </>],
  spinach: ['#e0efd4', <>
    {[[-42, 0.95, '#3a8a35'], [38, 0.95, '#3a8a35'], [-18, 1.1, '#4a9f3f'], [16, 1.1, '#4a9f3f']].map(([r, s, c]) => (
      <g key={r} transform={`translate(60 100) rotate(${r}) scale(${s})`}>
        <path d="M0-22C-20-30-22-58 0-78 22-58 20-30 0-22Z" fill={c as string} /><path d="M0 0v-66M0-36l-9-8M0-36l9-8M0-50l-7-7M0-50l7-7" stroke="#a7d68a" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    ))}
    <path d="M46 92q14 6 28 0v7q-14 6-28 0Z" fill="#d0a14a" />
  </>],
  herbs: ['#e8f1d6', <>
    {[-34, -12, 12, 34].map((r, i) => (
      <g key={r} transform={`translate(60 102) rotate(${r})`}>
        {stem('M0 0v-74', 3)}
        {[0, 1, 2, 3].map((n) => <g key={n}><ellipse cx="-8" cy={-34 - n * 13} rx="8" ry="4.5" transform={`rotate(28 -8 ${-34 - n * 13})`} fill={i % 2 ? '#3a8a35' : '#62ad47'} /><ellipse cx="8" cy={-34 - n * 13} rx="8" ry="4.5" transform={`rotate(-28 8 ${-34 - n * 13})`} fill={i % 2 ? '#2f7530' : '#4f9b3c'} /></g>)}
      </g>
    ))}
    <path d="M48 86h24v7H48Z" fill="#c8963e" />
  </>],
  rice: ['#f1e4d3', <>
    <path d="M30 44c-8 16-10 40-4 56 20 6 48 6 68 0 6-16 4-40-4-56-18 6-42 6-60 0Z" fill="#d8bd8c" /><path d="M94 100c6-16 4-40-4-56-4 2-8 3-12 3 6 16 6 38 0 56 6-1 11-2 16-3Z" fill="#bf9f68" />
    <path d="M28 46c0-14 14-20 32-20s32 6 32 20c-16 7-48 7-64 0Z" fill="#8f3d2c" />
    <g fill="#c26a50">{[[42, 36], [54, 33], [66, 35], [78, 38], [48, 43], [60, 42], [72, 44]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5" ry="2.2" transform={`rotate(${i * 37} ${x} ${y})`} />)}</g>
    <path d="M60 92V66M60 74c-7 0-10-4-10-9 7 0 10 3 10 9ZM60 82c7 0 10-4 10-9-7 0-10 3-10 9Z" stroke="#7d5f2c" strokeWidth="2.5" fill="#7d5f2c" />
  </>],
  groundnut: ['#f6ead3', <><Nut x={44} y={50} r={-24} /><Nut x={78} y={64} r={38} /><Nut x={48} y={86} r={8} /></>],
  turmeric: ['#fdebc4', <>
    <path d="M24 78c4-14 18-14 30-18 8-3 8-16 18-20 9-3 14 6 9 13-3 5-2 7 4 8 12 1 16 11 9 17-10 8-24 2-34 7-12 6-40 8-36-7Z" fill="#c98a2b" />
    <path d="M38 70l4 14M52 63l4 16M70 52l12 4M76 66l2 13" stroke="#9c6516" strokeWidth="2.5" strokeLinecap="round" />
    <ellipse cx="91" cy="69" rx="7" ry="9" fill="#f0941a" /><ellipse cx="91" cy="69" rx="3.5" ry="5" fill="#f9b64a" />
    <path d="M28 98q20-14 44 0Z" fill="#f0a41a" />
  </>],
  mango: ['#fdeec0', <>
    <g transform="translate(38 74) scale(.85)"><path d="M-26 2C-26-20-6-32 12-26S34 0 26 16 0 36-12 28-26 14-26 2Z" fill="#e9982a" /></g>
    <path d="M50 66c0-24 20-36 38-30s22 26 14 42-26 22-38 14-14-14-14-26Z" fill="#f6b52c" /><path d="M102 78c-8 16-26 22-38 14 20 0 34-16 34-48 9 8 10 22 4 34Z" fill="#e58a26" />
    {stem('M80 36q0-9 5-13', 5, '#6b4a2f')}{leaf(83, 27, 8, 1.1)}{shine('M62 60q2-9 9-13')}
  </>],
  banana: ['#fbf1c4', <>
    {[[0, '#e8b820'], [-16, '#f3c92e'], [-32, '#f9d74a']].map(([r, c]) => (
      <path key={r} transform={`rotate(${r} 84 30)`} d="M80 28c8 26 0 52-30 66 -3 2-5-2-3-5C62 74 68 52 72 30Z" fill={c as string} stroke="#c9961a" strokeWidth="1.5" />
    ))}
    <path d="M70 32c2-8 4-14 8-16h8c2 6 2 12-2 17Z" fill="#7a5a26" />
  </>],
  guava: ['#e9f3d3', <>
    <path d="M14 72c0-18 14-30 28-28s26 12 26 28-12 26-27 26-27-10-27-26Z" fill="#9cc24a" /><path d="M34 45q7-6 14 1" stroke="#5f7f28" strokeWidth="5" strokeLinecap="round" fill="none" />
    <circle cx="80" cy="72" r="26" fill="#b5d565" /><circle cx="80" cy="72" r="21" fill="#fdf6e3" /><circle cx="80" cy="72" r="12" fill="#f3e3b8" />
    <g fill="#c7a55b">{[[74, 66], [84, 65], [80, 73], [73, 77], [87, 76]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" />)}</g>{leaf(40, 42, -10, 0.9)}
  </>],
  coconut: ['#dff0dc', <>
    <path d="M22 62c0-22 18-32 38-32s38 10 38 32-16 40-38 40-38-18-38-40Z" fill="#5fae46" /><path d="M98 62c0 22-16 40-38 40-6 0-11-1-16-4 28 0 44-24 40-58 9 5 14 12 14 22Z" fill="#46913a" />
    <path d="M36 38 60 24l24 14c-6 8-42 8-48 0Z" fill="#fdf8e8" /><ellipse cx="60" cy="37" rx="13" ry="5" fill="#cfe6ea" /><path d="M66 36 78 10" stroke="#e2574c" strokeWidth="5" strokeLinecap="round" />
  </>],
  milk: ['#e2edf0', <>
    <path d="M48 20h24v14c0 8 12 12 12 26v36c0 5-3 8-8 8H44c-5 0-8-3-8-8V60c0-14 12-18 12-26Z" fill="#f7fbfb" stroke="#b7cfd4" strokeWidth="2.5" />
    <path d="M38 62h44v34c0 4-2 6-6 6H44c-4 0-6-2-6-6Z" fill="#fff" /><path d="M46 14h28v11H46Z" rx="3" fill="#2b7a35" /><path d="M46 70h28v18H46Z" fill="#dcefd2" /><path d="M60 85V77M60 80c-5 0-7-3-7-6 5 0 7 2 7 6Z" stroke="#2b7a35" strokeWidth="2" fill="#2b7a35" />
  </>],
  eggs: ['#f5e6d8', <>
    <Egg x={38} y={60} r={-6} /><Egg x={62} y={56} c="#e6bd92" /><Egg x={86} y={60} r={6} c="#cf9763" />
    <path d="M16 70q11-9 22 0t24 0 24 0 20 0l-6 26c-1 4-3 5-7 5H29c-4 0-6-1-7-5Z" fill="#8c8272" /><path d="M20 82h82" stroke="#6f6657" strokeWidth="3" />
  </>],
  honey: ['#fdebbf', <>
    <path d="M34 40h52c6 4 8 10 8 18v34c0 7-4 11-11 11H37c-7 0-11-4-11-11V58c0-8 2-14 8-18Z" fill="#e39a1c" /><path d="M94 58v34c0 7-4 11-11 11h-8c5-14 6-40 3-63h8c6 4 8 10 8 18Z" fill="#c67c10" />
    <path d="M32 24h56v15H32Z" fill="#6b4a2f" /><path d="M40 62h40v26H40Z" fill="#fff6dd" /><path d="M60 66l8 4.5v9L60 84l-8-4.5v-9Z" fill="#f2b632" />{shine('M33 58v14')}
  </>],
}
export const ART_OPTIONS = Object.keys(art)
export const artTint = (name: string) => (art[name] ?? art.tomato)[0]

export function ProduceArt({ name, title, ...rest }: { name: string; title?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 120" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} {...rest}>
      {(art[name] ?? art.tomato)[1]}
    </svg>
  )
}

const Crate = ({ x, y, w, items }: { x: number; y: number; w: number; items: string[] }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M6-8h${w - 12}v20H6Z`} fill="#4a3018" />
    {items.map((n, i) => <ProduceArt key={i} name={n} x={i * ((w - 92) / Math.max(items.length - 1, 1)) - 4} y={-74} width={100} height={100} />)}
    {[0, 1, 2].map((i) => <rect key={i} y={i * 25} width={w} height="21" rx="2" fill={['#d0a064', '#c39254', '#b58446'][i]} />)}
    <rect x="8" width="12" height="71" fill="#a87638" /><rect x={w - 20} width="12" height="71" fill="#a87638" />
  </g>
)

/** The home page picture: field rows running to the hills, with the morning's crates in front. */
export function HarvestScene() {
  return (
    <svg className="scene" viewBox="0 0 760 560" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Crates of mangoes, tomatoes, carrots and greens at the edge of a ploughed field at sunrise">
      <rect width="760" height="560" fill="#f7d98b" />
      <circle cx="520" cy="190" r="74" fill="#fdf1c9" />
      <path d="M0 230Q130 130 270 200T540 190 760 160V420H0Z" fill="#8bbf6a" />
      <path d="M0 270Q180 200 360 256T760 226V430H0Z" fill="#559a47" />
      <path d="M0 300Q380 262 760 300V560H0Z" fill="#2f7038" />
      <g stroke="#7cb950" strokeWidth="9" strokeDasharray="3 13" strokeLinecap="round">
        {[-520, -330, -180, -60, 60, 180, 330, 520].map((d) => <path key={d} d={`M${380 + d * 0.16} 292L${380 + d * 1.5} 560`} />)}
      </g>
      <g transform="translate(96 214)"><path d="M0 34h74v42H0Z" fill="#fff6dd" /><path d="M-10 38 37 4l47 34Z" fill="#b4552f" /><path d="M29 48h18v28H29Z" fill="#6b4a2f" /></g>
      <g transform="translate(636 150)"><path d="M0 150C6 90-6 50 8 0" stroke="#6b4a2f" strokeWidth="9" fill="none" />{[-160, -120, -60, -20, 20, 200].map((r) => <path key={r} transform={`translate(8 0) rotate(${r})`} d="M0 0Q34-22 76 6 36-4 0 0Z" fill="#1f5a2e" />)}</g>
      <Crate x={18} y={386} w={226} items={['spinach', 'carrot', 'herbs']} />
      <Crate x={516} y={386} w={226} items={['brinjal', 'onion', 'chilli']} />
      <Crate x={204} y={456} w={352} items={['mango', 'tomato', 'guava', 'banana', 'tomato']} />
    </svg>
  )
}
