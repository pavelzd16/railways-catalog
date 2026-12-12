import type { Marks, Marker } from './assembly'
import type { Fastening } from './registry'
import { composition, type Detail } from './composition'

function shortName(d: Detail, f: Fastening) {
  return d.name
    .replace('Подкладка ' + f.name, 'Подкладка')
    .replace('Двухвитковая шайба', 'Шайба')
    .replace('ЦП 369.102', '')
    .replace('ЦП 369.103', '')
    .replace('Подкладка ЖБРМ', 'Подкладка')
    .replace('Закладной болт М22×175', 'Закладной болт')
    .replace('Клеммный болт М22×75', 'Клеммный болт')
    .replace('Путевой шуруп 24×170', 'Путевой шуруп')
    .replace('Монорегулятор АРС-4', 'Монорегулятор')
    .replace('Изолирующая втулка ЦП-142', 'Втулка')
    .replace('Шайба-скоба ЦП-138', 'Шайба-скоба')
    .replace(/^(Подрельсовая|Упругая) прокладка|Прокладка под подкладку/, 'Прокладка')
    .trim()
}

function positions(f: Fastening, selected: number, { cand }: Marks) {
  const prefs =
    f.family === 'АРС'
      ? [
          [11, 5, 4, 6, 7],
          [1, 2, 4, 5],
        ]
      : f.family === 'ЖБР'
        ? [
            [11, 5, 3, 7, 1],
            [2, 6, 7, 3, 5],
          ]
        : [
            [11, 2, 7, 8],
            [6, 3, 7, 9, 5],
          ]
  const used = new Set<number>(),
    spots: Marker[][] = [[], []]
  function add(side: number, key: number) {
    const c = cand[side][key]
    if (!c || used.has(key) || spots[side].length >= 2 || c.x < 0.11 || c.x > 0.89) return
    used.add(key)
    spots[side].push(c)
  }
  const preferred = prefs[0].includes(selected) ? 0 : 1
  add(preferred, selected)
  add(1 - preferred, selected)
  for (let s = 0; s < 2; s++) {
    for (const n of [...prefs[s], ...Object.keys(cand[s]).map(Number)]) add(s, n)
    spots[s].sort((a, b) => a.y - b.y)
  }
  return spots
}

export function Callouts({
  item,
  selected,
  marks,
  pick,
}: {
  item: Fastening
  selected: number
  marks: Marks
  pick: (key: number) => void
}) {
  const parts = composition(item),
    mini = marks.width < 570
  return (
    <div className="fa-callouts">
      {positions(item, selected, marks).flatMap((side, s) =>
        side.map((a, j) => {
          const d = parts.find((v) => v.key === a.key)
          if (!d) return null
          const focus = a.key === selected
          const y2 = mini
            ? j
              ? 'calc(100% - 3px)'
              : '3px'
            : s === 0
              ? j
                ? '70%'
                : '19%'
              : j
                ? '69%'
                : '29%'
          const x = a.x * 100 + '%',
            y = a.y * 100 + '%'
          const edge = (mini ? 51 : 85) / marks.width,
            x2 = s ? 1 - edge : edge
          const elbow = (x2 + (a.x - x2) * (mini ? 0.36 : 0.4)) * 100 + '%'
          const color = focus ? '#ee5908' : '#627990'
          return (
            <div key={a.key}>
              <svg aria-hidden="true" width="100%" height="100%">
                <g stroke={color} strokeWidth={focus ? 1.8 : 1.3}>
                  <line x1={x2 * 100 + '%'} x2={elbow} y1={y2} y2={y2} />
                  <line x1={elbow} x2={x} y1={y2} y2={y} />
                </g>
                <circle cx={x} cy={y} r={focus ? 5 : 4} fill={color} stroke="white" strokeWidth="1.8" />
              </svg>
              <button
                style={{ [s ? 'right' : 'left']: mini ? 5 : 22, top: y2 }}
                className={focus ? 'fa-hot' : ''}
                aria-label={d.name}
                aria-pressed={focus}
                onClick={() => pick(a.key)}
              >
                {shortName(d, item)}
              </button>
            </div>
          )
        }),
      )}
    </div>
  )
}
