import { createGame, hotels, board, rate, actions, act, wealth } from './engine.js'
import { icon, img, esc, number, money, btn, colors, colorNames, pawn, coin, fields, pips } from './ui.js'
import { inspect } from './models.js'
import { renderMap, coords } from './map.js'
import { rules, descriptions } from './rules.js'

// All art is bundled. Reuse one short URL per asset when redrawing the board.
for (const key of Object.keys(art)) {
  const bytes = Uint8Array.from(atob(art[key].split(',')[1]), (c) => c.charCodeAt(0))
  art[key] = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
}
const $ = (sel) => document.querySelector(sel)
const STORAGE = 'resort-rivals-v1'
const dialog = $('dialog')
const delay = (ms) =>
  new Promise((resolve) =>
    setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms),
  )
let sound = true,
  audio,
  busy = false,
  s,
  options,
  selected,
  draft,
  noticeTimer
function newGame(names, paints = colors) {
  const state = createGame(names)
  state.players.forEach((p, i) => (p.color = paints[i]))
  return state
}
try {
  sound = localStorage.getItem('rr-sound') !== 'off'
  s = JSON.parse(localStorage.getItem(STORAGE))
  if (s) actions(s)
} catch {
  s = null
}
s ??= newGame(['Spieler 1', 'Spieler 2', 'Spieler 3', 'Spieler 4'])
document.body.style.setProperty('--sea', `url("${art.sea}")`)
function save(state = s) {
  try {
    localStorage.setItem(STORAGE, JSON.stringify(state))
    localStorage.setItem('rr-sound', sound ? 'on' : 'off')
  } catch {
    notice('Lokales Speichern ist in diesem Browser gesperrt.')
  }
}
function notice(text) {
  $('#notice').textContent = text
  $('#notice').classList.add('visible')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => $('#notice').classList.remove('visible'), 3000)
}
function chime(notes, length = 0.14) {
  if (!sound || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    notes.forEach((hz, i) => {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime + i * length * 0.58
      osc.frequency.value = hz
      osc.type = 'triangle'
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.exponentialRampToValueAtTime(0.1, t + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.001, t + length)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + length)
    })
  } catch {
    /* Sound is optional on devices with restricted audio. */
  }
}
const active = () => s.players[s.current]
const bidder = () => s.auction?.bidder ?? s.current
const nameOf = (id) => esc(s.players[id].name)
const has = (type) => options.some((a) => a.type === type)
const forType = (type) => options.filter((a) => a.type === type)
const group = (type) => [...new Set(forType(type).map((a) => a.hotel))]
const doors = (id) => s.entries.flatMap((h, i) => (h === id ? [i] : []))
const owns = (id) => s.properties.flatMap((p, i) => (p.owner === id ? [i] : []))
const cost = (id) => (s.properties[id].owner === null ? hotels[id].price : hotels[id].buyback)
const skip = () => btn('skip', s.phase === 'yellow' ? 'Weiter' : 'Verzichten', 'secondary')
const hotelButton = (cmd, id, caption, cls = '') =>
  btn(
    cmd + ':' + id,
    img(id) + '<span>' + hotels[id].name + '<small>' + caption + '</small></span>' + icon('ChevronRight', 17),
    'item ' + cls,
  )
const stageName = (id) => [...hotels[id].buildings, hotels[id].leisure][s.properties[id].level]
const subtitles = { green: 'Genehmigt', red: 'Abgelehnt', free: 'H · Gratisbau', double: '2× Baukosten' }
function header() {
  $('header').innerHTML = `
    <h1>${img('island')}<span>Resort <b>Rivals</b></span></h1>
    <nav>
    ${btn('rules', icon('BookOpen') + '<span>Spielregeln</span>', 'read', 'Spielregeln')}
    ${btn('sound', icon(sound ? 'Volume2' : 'VolumeX'), 'circle', sound ? 'Ton ausschalten' : 'Ton einschalten')}
    ${document.fullscreenEnabled ? btn('full', icon(document.fullscreenElement ? 'Minimize' : 'Maximize'), 'circle expand', document.fullscreenElement ? 'Vollbild verlassen' : 'Vollbild') : ''}
    ${btn('setup', icon('Plus') + '<span>Neues Spiel</span>', 'new', 'Neues Spiel')}
    </nav>`
}
function players() {
  return `<section class="players panel"><h2>${icon('UsersRound', 22)}Spieler
    <span class="round">${icon('RotateCw', 15)} Runde ${s.round}</span></h2>
    ${s.players
      .map(
        (
          p,
          i,
        ) => `<button data-do="player:${i}" class="player ${p.out ? 'out' : ''} ${i === bidder() ? 'now' : ''}"
      style="--color:${p.color}" title="${esc(p.name)} · Vermögen und Besitz">
      ${pawn(p.color)}<span>${esc(p.name)}</span>
      ${i === bidder() ? '<i class="pointer"></i>' : ''}
      <b>${p.out ? 'Bankrott' : coin + money(p.cash)}</b></button>`,
      )
      .join('')}
    </section>`
}
function history(all = false) {
  return (
    '<ul class="history">' +
    s.log
      .slice(0, all ? 160 : 5)
      .map((text) => {
        const p = s.players.find((p) => text.startsWith(p.name + ' '))
        return `<li style="--color:${p?.color || '#0cb0a8'}">${esc(text)}</li>`
      })
      .join('') +
    '</ul>'
  )
}
function actionBody() {
  const leisure = has('leisure') ? btn('parks', icon('Sparkles', 17) + 'Freizeit bauen', 'secondary') : ''
  const dice = btn('roll', img('die') + '<i>✦</i><i>✦</i><i>✦</i>', 'dice', 'Bewegungswürfel werfen')
  switch (s.phase) {
    case 'roll':
      return dice + btn('roll', icon('Dices', 26) + 'Würfeln', 'primary roll') + leisure
    case 'buy':
      return (
        '<h3>Grundstück kaufen?</h3>' +
        group('buy')
          .map((id) =>
            hotelButton(
              'buy',
              id,
              (s.properties[id].owner === null ? 'Kaufen' : 'Übernehmen') + ' · ' + money(cost(id)),
            ),
          )
          .join('') +
        skip()
      )
    case 'build':
      return (
        '<h3>Bauantrag stellen</h3>' +
        group('build')
          .map((id) => hotelButton('build', id, 'Ab ' + money(hotels[id].costs[s.properties[id].level])))
          .join('') +
        skip()
      )
    case 'freeBuild':
      return (
        '<h3>Gratis bauen</h3>' +
        group('freeBuild')
          .map((id) => hotelButton('freeBuild', id, stageName(id)))
          .join('') +
        skip()
      )
    case 'yellow':
    case 'freeEntry': {
      const free = s.phase === 'freeEntry'
      const ids = group('entry')
      return (
        `<h3>${free ? 'Gratiseingang' : 'Eingänge kaufen'}</h3>
        <label class="select"><select id="hotel" aria-label="Hotel wählen">${ids.map((id) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${hotels[id].name} · ${free ? 'Gratis' : money(hotels[id].entry)}</option>`).join('')}</select></label>
        <small>Wähle ein Feld auf dem Spielplan oder hier.</small>
        <div class="numbers">${forType('entry')
          .filter((a) => a.hotel === selected)
          .map((a) => btn('place:' + a.field, a.field))
          .join('')}</div>` + skip()
      )
    }
    case 'stay': {
      const id = s.entries[active().pos]
      return (
        '<h3>Übernachtung</h3>' +
        hotelButton('deed', id, money(rate(s, id)) + ' pro Nacht') +
        btn('stay', icon('Moon') + 'Nächte würfeln', 'primary')
      )
    }
    case 'debt':
      return (
        '<h3>Dir fehlen ' +
        money(s.debt.amount - active().cash) +
        '</h3><small>Versteigere eine Immobilie für die offene Rechnung über ' +
        money(s.debt.amount) +
        '.</small>' +
        group('auction')
          .map((id) => hotelButton('sell', id, 'Zur Auktion'))
          .join('')
      )
    case 'auction': {
      const { hotel, leader, highest, bidder: b } = s.auction
      return (
        '<h3>Auktion</h3>' +
        hotelButton(
          'deed',
          hotel,
          leader === null ? 'Noch kein Gebot' : nameOf(leader) + ' · ' + money(highest),
        ) +
        (has('bid')
          ? `<form id="offer"><input type="number" aria-label="Gebot in Dollar" min="${highest + 1}" max="${s.players[b].cash}" required value="${highest + 1}"><button class="primary">Bieten</button></form>`
          : '<small>Kein höheres Gebot möglich.</small>') +
        btn('pass', 'Passen', 'secondary')
      )
    }
    case 'end':
      return (
        '<div class="result">' +
        esc(s.log[0]) +
        '</div>' +
        leisure +
        (has('extra') ? btn('extra', icon('Dices') + 'Extrazug', 'primary') : '') +
        btn('end', 'Zug beenden' + icon('ArrowRight'), has('extra') ? 'secondary' : 'primary')
      )
    case 'over':
      return (
        icon('Trophy', 42) +
        '<h3>Ultimate Resort Tycoon</h3>' +
        btn('winner', 'Auswertung', 'primary') +
        btn('setup', 'Neues Spiel', 'secondary')
      )
  }
}
function turn() {
  const player = s.players[bidder()]
  const head = s.phase === 'over' ? ' gewinnt!' : s.phase === 'auction' ? ' bietet' : ' ist am Zug'
  return `<section class="turn panel phase-${s.phase}" aria-live="polite">
    <h2><span><strong style="color:${player.color}">${esc(player.name)}</strong>${head}</span>
    ${s.move && s.phase !== 'over' ? pips(s.move) : ''}</h2>
    ${s.permit && s.phase !== 'over' ? `<small class="permit ${s.permit}">${subtitles[s.permit]}</small>` : ''}
    ${s.nights && s.phase !== 'over' ? `<small>${s.nights} ${s.nights === 1 ? 'Nacht' : 'Nächte'} · ${money(s.nights * rate(s, s.entries[active().pos]))}</small>` : ''}
    ${actionBody()}</section>`
}
function render() {
  options = actions(s)
  if (!group('entry').includes(selected)) selected = group('entry')[0]
  header()
  renderMap(s, options, selected)
  $('aside').innerHTML =
    players() +
    turn() +
    `<section class="panel log">
    ${btn('history', icon('History', 21) + 'Spielverlauf' + icon('ChevronRight', 18), 'logtitle')}
    ${history()}</section>`
}

function modal(title, body, wide = false) {
  dialog.className = wide ? 'wide' : ''
  dialog.innerHTML = `<div class="modal-head"><h2>${title}</h2>${btn('close', icon('X'), 'circle', 'Schließen')}</div><div class="modal-body">${body}</div>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function showRules(open = 0) {
  modal(
    'Spielregeln',
    rules
      .map(
        ([title, body], i) => `<details ${i === open ? 'open' : ''}>
  <summary>${title}${icon('ChevronDown', 17)}</summary>${body}</details>`,
      )
      .join('') + '<p>Die Partie wird automatisch in diesem Browser gespeichert.</p>',
  )
  if (open) dialog.querySelector('[open]').scrollIntoView({ block: 'nearest' })
}
function deed(id) {
  const h = hotels[id],
    { level, owner } = s.properties[id],
    [subtitle, text] = descriptions[id]
  const nights = [1, 2, 3, 4, 5, 6]
  const action = options.find((a) => a.hotel === id)
  const buttons = {
    buy: ['buy', 'Kaufen · ' + money(cost(id))],
    build: ['build', 'Bauantrag stellen'],
    freeBuild: ['freeBuild', 'Gratis bauen'],
    auction: ['sell', 'Versteigern'],
    leisure: ['leisure', 'Freizeiteinrichtung kaufen'],
    entry: ['choose', 'Eingang platzieren'],
  }
  const link = buttons[action?.type]
  modal(
    'Besitzurkunde',
    `
    <div class="hero"><div class="model-view">${img(id)}</div><div><h2>${h.name}</h2><b>${subtitle}</b>
    <small>${icon('MapPin', 14)} ${h.location}</small></div></div>
    <p>${text}</p>
    <div class="owner">${owner === null ? icon('Landmark', 17) + ' Bank' : pawn(s.players[owner].color) + nameOf(owner)}
    <span>${level ? '★ ' + level + ' / ' + h.rates.length : 'Unbebaut'}</span></div>
    <div class="facts">${[
      ['Grundstück', h.price],
      ['Rückkauf', h.buyback],
      ['Eingang', h.entry],
    ]
      .map(([l, n]) => `<div>${l}<b>${money(n)}</b></div>`)
      .join('')}</div>
    <h3>Baufolge</h3>
    <ol class="buildings">${[...h.buildings, h.leisure].map((n, i) => `<li class="${level > i ? 'built' : ''}"><span>${i + 1}. ${n}${i === h.buildings.length ? ' · Freizeit' : ''}</span><b>${money(h.costs[i])}</b></li>`).join('')}</ol>
    <h3>Übernachtungskosten in $</h3>
    <div class="prices"><table><thead><tr><th>Stufe</th>${nights.map((n) => '<th>' + n + ' N.</th>').join('')}</tr></thead>
    <tbody>${h.rates.map((r, i) => `<tr class="${level === i + 1 ? 'current' : ''}"><th>${i + 1}</th>${nights.map((n) => '<td>' + number(n * r) + '</td>').join('')}</tr>`).join('')}</tbody></table></div>
    <p>Eingänge an Feld ${doors(id).join(', ') || '–'}<br>Freie Plätze an Feld ${board.flatMap((b, i) => (b.allowed.includes(id) && s.entries[i] === null ? [i] : [])).join(', ') || '–'}</p>
    ${link ? btn(link[0] + ':' + id, link[1], 'primary') : ''}`,
    true,
  )
  inspect(id,dialog.querySelector('.model-view'))
}
function tile(i) {
  const { type, adjacent, line, allowed } = board[i]
  const notes = {
    start: 'Hier beginnt eure Reise.',
    buy: 'Kaufe ein angrenzendes Grundstück oder übernimm es, solange es noch unbebaut ist.',
    build: 'Beantrage ein oder mehrere Gebäude auf einem eigenen Grundstück.',
    freeBuild: 'Baue ein Gebäude oder die Freizeiteinrichtung gratis.',
    freeEntry: 'Setze einen zusätzlichen Eingang gratis.',
  }
  const lineInfo = {
    yellow: 'Gelbe Linie · Beim Überqueren kannst du pro bebautem Hotel einen Eingang kaufen.',
    red: 'Rote Linie · Beim Überqueren erhältst du 2.000 $. Zu zweit entfällt das Einkommen.',
  }
  const hotel = s.entries[i]
  modal(
    (i ? 'Feld ' + i + ' · ' : '') + fields[type],
    `<p>${notes[type]}</p>
    ${line ? '<p><b>' + lineInfo[line] + '</b></p>' : ''}<h3>Angrenzende Resorts</h3>
    ${adjacent.map((id) => hotelButton('deed', id, hotel === id ? 'Eingang · ' + money(rate(s, id)) + ' pro Nacht' : !allowed.includes(id) ? 'Eingang gesperrt' : hotel !== null ? 'Feld belegt' : 'Eingang möglich')).join('')}`,
  )
}
function profile(i) {
  const p = s.players[i]
  modal(
    pawn(p.color) + nameOf(i),
    `
    <div class="facts"><div>Bargeld<b>${money(p.cash)}</b></div><div>Vermögen<b>${money(wealth(s, i))}</b></div>
    <div>Eingänge<b>${owns(i).reduce((n, h) => n + doors(h).length, 0)}</b></div></div>
    <h3>Immobilien</h3>${
      owns(i)
        .map((h) =>
          hotelButton('deed', h, 'Stufe ' + s.properties[h].level + ' · ' + money(rate(s, h)) + ' pro Nacht'),
        )
        .join('') || '<p>Noch keine Immobilien.</p>'
    }
    <h3>Statistik</h3><dl>${Object.entries({
      purchases: 'Gekaufte Grundstücke',
      buildings: 'Errichtete Gebäude',
      completed: 'Vollendete Hotels',
      entries: 'Platzierte Eingänge',
      income: 'Übernachtungseinnahmen',
      expenses: 'Übernachtungsausgaben',
      highestIncome: 'Höchste Einnahme',
      highestExpense: 'Höchste Rechnung',
      approved: 'Genehmigte Anträge',
      rejected: 'Abgelehnte Anträge',
      freeBuilds: 'Gratisbauten',
      doubles: 'Doppelte Baukosten',
      auctions: 'Gewonnene Auktionen',
      turns: 'Spielzüge',
      laps: 'Umrundungen',
    })
      .map(([k, l]) => `<dt>${l}</dt><dd>${/income|expense/i.test(k) ? money(p.stats[k]) : p.stats[k]}</dd>`)
      .join('')}</dl>
    ${s.phase === 'over' ? btn('winner', 'Zur Auswertung', 'secondary') : ''}`,
  )
}
function winner() {
  modal(
    'Ultimate Resort Tycoon',
    `
    <div class="celebrate">${icon('Trophy', 66)}<h2>${nameOf(s.winner)} gewinnt!</h2>
    ${s.turn} Züge · ${Math.ceil((s.endedAt - s.startedAt) / 60000)} Min.</div>
    ${s.ranking.map((id, i) => btn('player:' + id, i + 1 + '. ' + pawn(s.players[id].color) + nameOf(id) + '<b>' + money(wealth(s, id)) + '</b>' + icon('ChevronRight', 16), 'ranking')).join('')}
    <p>Wähle einen Namen für die vollständige Statistik.</p>${btn('setup', 'Neues Spiel', 'primary')}`,
  )
}
function setup() {
  const n = draft.count
  modal(
    'Neues Spiel',
    `<p>Spielt reihum an einem Gerät. Tragt die jüngste Person zuerst ein und wählt eure Spielfiguren.</p>
    <div class="numbers">${[2, 3, 4].map((num) => btn('count:' + num, num + ' Spieler', n === num ? 'on' : '')).join('')}</div>
    <form id="start">${draft.names
      .slice(0, n)
      .map(
        (name, i) => `<div class="setup-row">
    <input aria-label="Name von Spieler ${i + 1}" data-name="${i}" placeholder="Spieler ${i + 1}" maxlength="16" value="${esc(name)}">
    <div>${colors.map((c, j) => btn('paint:' + i + ':' + j, pawn(c), c === draft.colors[i] ? 'chosen' : '', colorNames[j])).join('')}</div></div>`,
      )
      .join('')}
    ${s.turn > 1 || s.move ? '<p>Beim Start wird die aktuelle Partie ersetzt.</p>' : ''}
    <button class="primary">Spiel starten ${icon('ArrowRight')}</button></form>`,
  )
}
function launch() {
  const names = draft.names.slice(0, draft.count).map((n, i) => n.trim() || 'Spieler ' + (i + 1))
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) {
    const input = $('[data-name="0"]')
    input.setCustomValidity('Bitte verwendet unterschiedliche Namen.')
    input.reportValidity()
    input.setCustomValidity('')
    return
  }
  s = newGame(names, draft.colors)
  dialog.close()
  chime([523, 659, 784])
  save()
  render()
}
function plan(id, count = 1) {
  const h = hotels[id],
    l = s.properties[id].level
  const sum = h.costs.slice(l, l + count).reduce((a, b) => a + b)
  modal(
    'Bauantrag · ' + h.name,
    `<p>Wie viele Gebäude möchtest du beantragen?</p>
    <div class="numbers">${forType('build')
      .filter((a) => a.hotel === id)
      .map((a) => btn('plan:' + id + ':' + a.count, a.count, a.count === count ? 'on' : ''))
      .join('')}</div>
    <ol class="buildings">${h.buildings
      .slice(l, l + count)
      .map((n, i) => `<li><span>${l + i + 1}. ${n}</span><b>${money(h.costs[l + i])}</b></li>`)
      .join('')}</ol>
    <div class="owner">Gesamt <b>${money(sum)}</b></div>
    <p>Der Antrag ist verbindlich. Grün bewilligt den Bau, Rot lehnt ihn ab. Bei H baust du kostenlos, bei 2× zahlst du <b>${money(sum * 2)}</b>.</p>
    ${sum * 2 > active().cash ? '<p class="warning">Bei Geldmangel musst du versteigern.</p>' : ''}
    ${btn('permit:' + id + ':' + count, 'Bauwürfel werfen', 'primary')}`,
  )
}
function confirmAction(type, id) {
  const h = hotels[id],
    p = s.properties[id]
  const [title, question, label] = {
    buy: () => [
      p.owner === null ? 'Grundstück kaufen' : 'Grundstück übernehmen',
      p.owner === null
        ? 'Das Grundstück gehört der Bank. Ab deinem nächsten Zug kannst du hier bauen.'
        : 'Du zahlst den Rückkaufpreis direkt an ' + (p.owner === null ? '' : nameOf(p.owner)) + '.',
      'Für ' + money(cost(id)) + (p.owner === null ? ' kaufen' : ' übernehmen'),
    ],
    sell: () => [
      'Auktion starten',
      s.debt?.count && s.debt.hotel === id
        ? 'Deine Baupflicht für dieses Grundstück entfällt.'
        : 'Die Immobilie wird mit allen Gebäuden und Eingängen versteigert. Ohne Gebote geht sie ohne Erlös an die Bank.',
      'Versteigern',
    ],
    leisure: () => [
      'Freizeit bauen',
      h.leisure + ' erhöht den Preis pro Nacht auf ' + money(h.rates.at(-1)) + '.',
      'Für ' + money(h.costs.at(-1)) + ' bauen',
    ],
    freeBuild: () => [
      'Gratis bauen',
      stageName(id) + ' erhöht den Preis pro Nacht auf ' + money(h.rates[p.level]) + '.',
      'Gratis bauen',
    ],
  }[type]()
  modal(
    title,
    hotelButton('deed', id, 'Besitzurkunde') +
      '<p>' +
      question +
      '</p>' +
      btn('confirm:' + id + ':' + type, label, 'primary'),
  )
}

async function play(action) {
  const { type } = action
  const before = s.current,
    at = active().pos
  busy = true
  dialog.close()
  const random = Math.random()
  const next = act(structuredClone(s), action, () => random)
  save(next)
  const face = Math.floor(random * 6) + 1
  if (['roll', 'stay', 'build'].includes(type)) {
    const stage = $('.turn')
    chime([200, 320, 230, 430, 280, 450, 300], 0.088)
    stage.innerHTML = '<h2>' + nameOf(before) + '</h2><div class="tumble">' + img('die') + '</div>'
    await delay(480)
    const result = type === 'build' ? subtitles[next.permit || 'red'] : pips(face)
    stage.innerHTML = '<h2>' + nameOf(before) + '</h2><div class="outcome">' + result + '</div>'
    if (type === 'roll') {
      const token = $('#token' + before)
      token.classList.remove('shared')
      let pos = at
      do {
        pos = (pos + 1) % board.length
        token.style.cssText = coords(pos) + ';--shift:0;--token:' + active().color
        chime([480 + pos * 6], 0.1)
        await delay(155)
      } while (pos !== next.players[before].pos)
    }
    await delay(type === 'roll' ? 260 : 710)
  }
  s = next
  render()
  busy = false
  if (s.phase === 'over') {
    chime([523, 659, 784, 1047], 0.32)
    winner()
  } else if (s.players[before].out) {
    notice(s.players[before].name + ' ist bankrott.')
    chime([392, 330, 262], 0.25)
  } else if (['buy', 'entry', 'freeBuild', 'leisure', 'build', 'stay'].includes(type))
    chime(type === 'stay' || s.permit === 'red' ? [350, 260] : [659, 880])
  else if (type !== 'roll') chime([486], 0.08)
}
function handle(command) {
  const [op, arg, param] = command.split(':'),
    id = Number(arg)
  switch (op) {
    case 'close':
      return dialog.close()
    case 'rules':
      return showRules()
    case 'legend':
      return showRules({ buy: 2, build: 3, freeBuild: 4, freeEntry: 5 }[arg])
    case 'sound':
      sound = !sound
      header()
      save()
      return chime([640, 810])
    case 'full':
      return (
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      ).catch(() => notice('Vollbild ist hier nicht verfügbar.'))
    case 'history':
      return modal('Spielverlauf', history(true))
    case 'deed':
      return deed(id)
    case 'tile':
      return tile(id)
    case 'player':
      return profile(id)
    case 'setup':
      draft = { count: s.players.length, names: [], colors: [] }
      for (let i = 0; i < 4; i++) {
        draft.names.push(s.players[i]?.name ?? 'Spieler ' + (i + 1))
        draft.colors.push(s.players[i]?.color ?? colors.find((c) => !draft.colors.includes(c)))
      }
      return setup()
    case 'count':
      draft.count = id
      return setup()
    case 'paint': {
      const c = colors[+param],
        other = draft.colors.indexOf(c)
      if (other >= 0) draft.colors[other] = draft.colors[id]
      draft.colors[id] = c
      return setup()
    }
    case 'build':
    case 'plan':
      return plan(id, Number(param) || 1)
    case 'permit':
      return play({ type: 'build', hotel: id, count: Number(param) })
    case 'buy':
    case 'sell':
    case 'leisure':
    case 'freeBuild':
      return confirmAction(op, id)
    case 'confirm':
      return play({ type: param === 'sell' ? 'auction' : param, hotel: id })
    case 'parks':
      return modal(
        'Freizeiteinrichtungen',
        group('leisure')
          .map((h) => hotelButton('leisure', h, hotels[h].leisure + ' · ' + money(hotels[h].costs.at(-1))))
          .join(''),
      )
    case 'choose':
      selected = id
      dialog.close()
      return render()
    case 'place':
      return play({ type: 'entry', hotel: selected, field: id })
    case 'winner':
      return winner()
    default:
      return play({ type: op })
  }
}
document.addEventListener('fullscreenchange', header)
document.addEventListener('input', ({ target }) => {
  if (target.hasAttribute('data-name')) draft.names[+target.dataset.name] = target.value
  if (target.id === 'hotel') {
    selected = +target.value
    render()
  }
})
document.addEventListener('click', (e) => {
  if (busy) return
  const button = e.target.closest('[data-do]')
  if (button) handle(button.dataset.do)
  if (e.target === dialog) dialog.close()
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (busy) return
  if (e.target.id === 'start') launch()
  if (e.target.id === 'offer') play({ type: 'bid', amount: e.target.querySelector('input').valueAsNumber })
})
render()
