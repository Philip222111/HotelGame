import { hotels, board, rate } from './engine.js'
import { img, esc, money, btn, pawn, coin, fields, hotelAt, icon } from './ui.js'

// Columns and rows in the 11×9 perimeter. The corner cells are inset slightly.
export function coords(i) {
  const col = i < 8 ? 0 : i < 18 ? i - 8 : i < 26 ? 10 : 36 - i
  const row = i < 8 ? 8 - i : i < 18 ? 0 : i < 26 ? i - 18 : 8
  const bend = (v, limit) => (v === 0 || v === limit ? 0.22 : 0)
  return `left:${6.2 + 8.76 * col + Math.sign(5 - col) * bend(row, 8) * bend(col, 10)}%;top:${8.15 + 9.46 * row + Math.sign(4 - row) * bend(row, 8) * bend(col, 10)}%`
}

export function mapHTML(s, options, selected) {
  const places = options.filter((a) => a.type === 'entry' && a.hotel === selected)
  const choices = options.map((a) => a.hotel)
  const hint = places.length ? 'Wähle ein markiertes Feld' : ''
  const tiles = board
    .map(({ type, adjacent, line }, i) => {
      const door = s.entries[i]
      const prop = s.properties[door]
      const available = places.some((a) => a.field === i)
      const title =
        (i ? 'Feld ' + i + ' · ' : '') +
        fields[type] +
        (prop
          ? ' · Eingang zu ' + hotels[door].name
          : ' · ' + adjacent.map((h) => hotels[h].name).join(' / '))
      return `<div class="space ${line || ''}" style="${coords(i)}">
      ${btn(
        available ? 'place:' + i : 'tile:' + i,
        (i ? img(type) : '<b>' + icon('ArrowUp') + ' START</b>') +
          (prop
            ? `<span class="door" style="background:${s.players[prop.owner].color}">${icon('KeyRound', 15)}</span>`
            : '') +
          (available ? `<em>${i}</em>` : ''),
        'tile ' + type + (available ? ' allowed' : ''),
        available ? 'Eingang setzen · ' + title : title,
      )}
      </div>`
    })
    .join('')
  const resorts = hotelAt
    .map((id, j) => {
      const h = hotels[id],
        { owner, level } = s.properties[id],
        player = s.players[owner]
      const label = player
        ? pawn(player.color) + (level ? money(rate(s, id)) + ' / Nacht' : 'Grundstück')
        : coin + money(h.price)
      return `<button class="resort ${choices.includes(id) ? 'option' : ''} ${id === selected ? 'chosen' : ''}" data-do="deed:${id}"
      style="--x:${20.6 + (j % 4) * 19.6}%;--y:${j < 4 ? 29.3 : 62.4}%;--owner:${player?.color || '#fff'}" title="Besitzurkunde · ${h.name}${player ? ' · ' + esc(player.name) : ''}">
      ${img(id, 'model')}
      <span class="sign"><strong>${h.name}</strong><span>${label}</span></span>
      ${level ? `<span class="level">${icon('Star', 15)} ${level}</span>` : ''}
      </button>`
    })
    .join('')
  const tokens = s.players
    .map((p, i) => {
      if (p.out) return ''
      const sharing = s.players.filter((q) => !q.out && q.pos === p.pos)
      const shift = sharing.indexOf(p) - (sharing.length - 1) / 2
      return `<span class="token ${i === s.current ? 'current' : ''} ${sharing.length > 1 ? 'shared' : ''}" id="token${i}" style="${coords(p.pos)};--shift:${shift};--token:${p.color}">${pawn(p.color)}</span>`
    })
    .join('')
  return `<div class="track">
    <div class="flight"><svg viewBox="0 0 600 70" preserveAspectRatio="none"><path d="M4 50 C125 -17 186 76 276 41 C400 -9 350 78 327 44 S490 73 596 19"/></svg>${img('plane')}</div>
    <div class="yacht">${img('boat')}</div>
    ${tiles}${resorts}${tokens}
    <div class="legend">${
      hint
        ? icon('KeyRound') + hint
        : Object.entries(fields)
            .filter(([k]) => k !== 'start')
            .map(([key, name]) => btn('legend:' + key, img(key) + name))
            .join('')
    }
    </div></div>`
}
