import { hotels, board, rate } from './engine.js'
import { img, esc, money, btn, pawn, coin, fields, icon } from './ui.js'
import { sites, coords, percent } from './layout.js'
import { paintBoard } from './landscape.js'
import { setupResorts } from './models.js'
export { coords }

function overlay(s, options, selected) {
  const places = options.filter((a) => a.type === 'entry' && a.hotel === selected)
  const choices = options.map((a) => a.hotel)
  const tiles = board
    .map(({ type, adjacent }, i) => {
      const door = s.entries[i],
        prop = s.properties[door]
      const available = places.some((a) => a.field === i)
      const title =
        (i ? 'Feld ' + i + ' · ' : '') +
        fields[type] +
        (prop
          ? ' · Eingang zu ' + hotels[door].name
          : ' · ' + adjacent.map((h) => hotels[h].name).join(' / '))
      return `<div class="space" style="${coords(i)}">
      ${btn(
        available ? 'place:' + i : 'tile:' + i,
        (i ? img(type) : '<b>' + icon('ArrowUp') + 'START</b>') +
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
  const resorts = sites
    .map(([x, y, , , sign], id) => {
      const h = hotels[id],
        { owner, level } = s.properties[id],
        player = s.players[owner]
      const label = player
        ? pawn(player.color) + (level ? money(rate(s, id)) + ' / Nacht' : 'Grundstück')
        : coin + money(h.price)
      return `<button class="resort ${choices.includes(id) ? 'option' : ''} ${id === selected ? 'chosen' : ''}" data-do="deed:${id}"
      style="${percent(x, sign)};--owner:${player?.color || '#ad8051'}" title="Besitzurkunde und 3D-Modell · ${h.name}${player ? ' · ' + esc(player.name) : ''}">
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
  return (
    tiles +
    resorts +
    tokens +
    `<div class="legend">${
      places.length
        ? icon('KeyRound') + 'Wähle ein markiertes Feld'
        : Object.entries(fields)
            .filter(([k]) => k !== 'start')
            .map(([key, name]) => btn('legend:' + key, img(key) + name))
            .join('')
    }
    </div>`
  )
}

export function renderMap(s, options, selected) {
  const map = document.querySelector('#map')
  if (!map.firstElementChild) {
    map.innerHTML = `<div class="track"><canvas class="terrain" aria-hidden="true"></canvas>${img('plane', 'plane')}${img('boat', 'yacht')}<div class="scenery"></div><div class="pieces"></div></div>`
    paintBoard(map.querySelector('.terrain'))
    setupResorts(map.querySelector('.scenery'))
  }
  map.querySelector('.pieces').innerHTML = overlay(s, options, selected)
}
