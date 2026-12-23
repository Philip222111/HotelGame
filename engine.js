// All prices are integer dollars. costs and rates end with the leisure stage.
export const hotels = [
  {
    name: 'Abyssara', location: 'Malediven · Indischer Ozean',
    buildings: ['Ocean Crown', 'Coral Suites', 'Sapphire Dome', 'Neptune Palace'],
    leisure: 'Atlantis Marine World',
    price: 2800, buyback: 4200, entry: 550,
    costs: [1400, 1700, 2100, 2400, 1900], rates: [250, 500, 800, 1200, 1750],
  },
  {
    name: "Sol'Zahara", location: 'Arabische Wüste · Vereinigte Arabische Emirate',
    buildings: ["Sultan's Palace", 'Golden Dunes', 'Emerald Oasis', 'Royal Mirage', 'Palace of Eternity'],
    leisure: 'Golden Mirage Adventure Park',
    price: 3000, buyback: 4500, entry: 600,
    costs: [1300, 1500, 1800, 2200, 2500, 2000], rates: [250, 450, 700, 1000, 1400, 2000],
  },
  {
    name: 'Volcán Noctis', location: 'Vulkaninsel · Südpazifik',
    buildings: ['Obsidian Lodge', 'Magma Heights', 'Phoenix Citadel'],
    leisure: 'Inferno Thermal World',
    price: 1800, buyback: 2700, entry: 350,
    costs: [1000, 1200, 1500, 1000], rates: [250, 450, 750, 1000],
  },
  {
    name: 'Aurora Elysium', location: 'Nordnorwegen · Arktis',
    buildings: ['Frost Palace', 'Crystal Igloos', 'Northern Crown'],
    leisure: 'Aurora Snow Kingdom',
    price: 1600, buyback: 2400, entry: 300,
    costs: [900, 1100, 1300, 900], rates: [200, 400, 650, 900],
  },
  {
    name: "Kai'Loa", location: 'Privatinsel · Französisch-Polynesien',
    buildings: ["Kai'Loa Private Island"], leisure: 'Paradise Lagoon',
    price: 1000, buyback: 1500, entry: 200,
    costs: [1000, 700], rates: [250, 400],
  },
  {
    name: 'Skyvana', location: 'Himalaya · Hochgebirge',
    buildings: ['Cloudspire', 'Horizon Tower', 'Celestial Bridge', "Heaven's Crown"],
    leisure: 'Skybound Adventure World',
    price: 2200, buyback: 3300, entry: 450,
    costs: [1100, 1300, 1600, 2000, 1400], rates: [200, 400, 650, 950, 1350],
  },
  {
    name: 'Xanthara', location: 'Regenwald · Mittelamerika',
    buildings: ['Temple of Dawn', 'Emerald Canopy', 'Jaguar Sanctuary', 'Waterfall Palace', 'The Golden Pyramid'],
    leisure: 'Lost Empire Expedition',
    price: 1700, buyback: 2550, entry: 350,
    costs: [800, 950, 1150, 1350, 1600, 1250], rates: [150, 300, 500, 700, 950, 1300],
  },
  {
    name: 'Lunara', location: 'Künstliche Insel · Pazifischer Ozean',
    buildings: ['Moonbase One', 'Nebula Suites', 'Infinity Sphere'],
    leisure: 'Cosmic Universe',
    price: 2400, buyback: 3600, entry: 500,
    costs: [1400, 1750, 2100, 1500], rates: [300, 550, 900, 1300],
  },
]

function tile(type, ...adjacent) {
  return { type, adjacent, allowed: [...adjacent], line: null }
}

// The track starts in the lower left. Lines trigger on entering the marked tile,
// even when the moving token skips past another token there.
export const board = [
  tile('start', 6),
  tile('buy', 6), tile('buy', 6), tile('build', 6), tile('buy', 6, 4),
  tile('freeBuild', 4), tile('buy', 4), tile('build', 4), tile('freeEntry', 4),
  tile('buy', 4), tile('buy', 4, 1), tile('build', 1), tile('buy', 1), tile('buy', 1, 3),
  tile('build', 3), tile('buy', 3, 5), tile('build', 5), tile('buy', 5), tile('freeEntry', 5),
  tile('build', 5), tile('buy', 5), tile('freeBuild', 5), tile('buy', 5, 7),
  tile('build', 7), tile('buy', 7), tile('freeBuild', 7), tile('build', 7),
  tile('buy', 7), tile('buy', 7, 0), tile('build', 0), tile('buy', 0), tile('buy', 0, 2),
  tile('freeEntry', 2), tile('buy', 2, 6), tile('build', 6), tile('freeBuild', 6),
]
board[0].line = 'red'
board[18].line = 'yellow'
for (const i of [0, 8, 18, 26]) board[i].allowed = []

const permitFaces = ['green', 'green', 'green', 'red', 'free', 'double']
const permitText = { green: 'Genehmigt', red: 'Abgelehnt', free: 'Gratisbau', double: 'Doppelte Baukosten' }
const money = value => value.toLocaleString('de-DE') + ' $'
const die = rng => Math.floor(rng() * 6) + 1
const owns = (s, id) => s.properties.some(p => p.owner === id)
const active = s => s.players[s.current]
const survivors = s => s.players.filter(p => !p.out).length

function note(s, text) {
  s.log.unshift(text)
  if (s.log.length > 160) s.log.pop()
}

function newPlayer(name) {
  return {
    name: name.trim(), cash: 12000, pos: 0, out: false,
    stats: {
      purchases: 0, buildings: 0, completed: 0, entries: 0, income: 0,
      expenses: 0, highestIncome: 0, highestExpense: 0, approved: 0, rejected: 0,
      freeBuilds: 0, doubles: 0, auctions: 0, turns: 0, laps: 0,
    },
  }
}

export function createGame(names) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 4 ||
      names.some(name => typeof name !== 'string' || !name.trim())) {
    throw new Error('Bitte zwei bis vier Namen eingeben.')
  }
  return {
    players: names.map(newPlayer), current: 0, turn: 1, round: 1, phase: 'roll',
    properties: hotels.map(() => ({ owner: null, level: 0, changedAt: 0 })),
    entries: board.map(() => null), boughtEntries: [],
    log: [names[0].trim() + ' beginnt die Partie.'],
    move: null, nights: null, permit: null, debt: null, auction: null, rivalAtLanding: null,
    winner: null, ranking: [], startedAt: Date.now(), endedAt: null,
  }
}

export function rate(s, hotel) {
  return hotels[hotel].rates[s.properties[hotel].level - 1] ?? 0
}

export function wealth(s, player) {
  return s.properties.reduce((total, property, id) => {
    if (property.owner !== player) return total
    const h = hotels[id]
    const units = h.costs.slice(0, property.level).reduce((a, b) => a + b, 0)
    const doors = s.entries.filter(value => value === id).length
    return total + h.price + units + doors * h.entry
  }, s.players[player].cash)
}

// Regular purchases need a previous turn of ownership. A permit may risk
// insolvency, so the affordability check belongs after the permit roll.
function development(s, type) {
  const options = []
  s.properties.forEach(({ owner, level, changedAt }, hotel) => {
    if (owner !== s.current || changedAt >= s.turn) return
    const h = hotels[hotel]
    const left = h.buildings.length - level
    if (type === 'leisure' && left === 0 && active(s).cash >= h.costs[level]) {
      options.push({ type, hotel })
    }
    if (type === 'freeBuild' && left >= 0) options.push({ type, hotel })
    if (type === 'build') {
      for (let count = 1; count <= left; count++) options.push({ type, hotel, count })
    }
  })
  return options
}

function entrances(s) {
  const options = []
  if (s.entries.filter(id => id !== null).length >= 30) return options
  board.forEach(({ allowed }, field) => {
    if (s.entries[field] !== null) return
    for (const hotel of allowed) {
      const p = s.properties[hotel]
      if (p.owner !== s.current || !p.level) continue
      if (s.phase === 'yellow' && (s.boughtEntries.includes(hotel) || active(s).cash < hotels[hotel].entry)) continue
      options.push({ type: 'entry', hotel, field })
    }
  })
  return options
}

function purchasePrice(s, hotel) {
  return s.properties[hotel].owner === null ? hotels[hotel].price : hotels[hotel].buyback
}

function purchases(s) {
  return board[active(s).pos].adjacent.filter(hotel => {
    const p = s.properties[hotel]
    return !p.level && p.owner !== s.current && active(s).cash >= purchasePrice(s, hotel)
  }).map(hotel => ({ type: 'buy', hotel }))
}

export function actions(s) {
  switch (s.phase) {
    case 'roll': return [{ type: 'roll' }, ...development(s, 'leisure')]
    case 'yellow':
    case 'freeEntry': return [...entrances(s), { type: 'skip' }]
    case 'buy': return [...purchases(s), { type: 'skip' }]
    case 'build':
    case 'freeBuild': return [...development(s, s.phase), { type: 'skip' }]
    case 'stay': return [{ type: 'stay' }]
    case 'debt': return s.properties.flatMap((p, hotel) =>
      p.owner === s.current ? [{ type: 'auction', hotel }] : [])
    case 'auction': {
      const { bidder, highest } = s.auction
      const options = []
      if (s.players[bidder].cash > highest) options.push({ type: 'bid', amount: highest + 1 })
      return [...options, { type: 'pass' }]
    }
    case 'end': {
      const options = [...development(s, 'leisure'), { type: 'end' }]
      if (s.move === 6) options.push({ type: 'extra' })
      return options
    }
    case 'over': return []
    default: throw new Error('Unbekannte Spielphase.')
  }
}

function nextTurn(s, extra = false) {
  if (!extra) {
    do {
      s.current = (s.current + 1) % s.players.length
      if (!s.current) s.round++
    } while (active(s).out)
  }
  s.turn++
  s.phase = 'roll'
  s.move = s.nights = s.permit = s.rivalAtLanding = null
  s.boughtEntries = []
  if (extra) note(s, active(s).name + ' nutzt den Extrazug.')
}

function atRivalEntrance(s) {
  const hotel = s.entries[active(s).pos]
  return hotel !== null && s.properties[hotel].owner !== s.current
}

function finishField(s) {
  s.phase = (s.rivalAtLanding ?? atRivalEntrance(s)) ? 'stay' : 'end'
}

function land(s) {
  s.phase = board[active(s).pos].type
  if (s.phase !== 'start') {
    if (actions(s).some(a => a.type !== 'skip')) return
    const reasons = {
      buy: 'Kein Grundstück zum Kauf verfügbar.',
      build: 'Kein Bauantrag möglich.',
      freeBuild: 'Kein Gratisbau möglich.',
      freeEntry: 'Kein Gratiseingang möglich.',
    }
    note(s, reasons[s.phase])
  }
  finishField(s)
}

function move(s, rng) {
  const player = active(s)
  player.stats.turns++
  s.move = die(rng)
  note(s, player.name + ' würfelt eine ' + s.move + '.')
  let yellow = false
  let steps = 0
  do {
    steps++
    player.pos = (player.pos + 1) % board.length
    const { line } = board[player.pos]
    if (line === 'red') {
      player.stats.laps++
      if (survivors(s) > 2) {
        player.cash += 2000
        note(s, player.name + ' erhält 2.000 $ von der Bank.')
      } else note(s, 'Im Duell entfällt das Rundeneinkommen.')
    }
    if (line === 'yellow') yellow = true
  } while (steps < s.move || s.players.some(p => p !== player && !p.out && p.pos === player.pos))
  // An auction during the field action can change who owns this entrance.
  s.rivalAtLanding = atRivalEntrance(s)
  if (steps > s.move) note(s, player.name + ' überspringt besetzte Felder.')
  if (yellow) {
    s.phase = 'yellow'
    if (entrances(s).length) return
    note(s, 'Kein Eingang zum Kauf verfügbar.')
  }
  land(s)
}

function buy(s, hotel) {
  const p = s.properties[hotel]
  const player = active(s)
  const price = purchasePrice(s, hotel)
  player.cash -= price
  player.stats.purchases++
  if (p.owner !== null) s.players[p.owner].cash += price
  const verb = p.owner === null ? ' kauft ' : ' übernimmt '
  note(s, player.name + verb + hotels[hotel].name + ' für ' + money(price) + '.')
  p.owner = s.current
  p.changedAt = s.turn
  finishField(s)
}

function place(s, hotel, field) {
  const player = active(s)
  const free = s.phase === 'freeEntry'
  if (!free) {
    player.cash -= hotels[hotel].entry
    s.boughtEntries.push(hotel)
  }
  player.stats.entries++
  s.entries[field] = hotel
  note(s, hotels[hotel].name + ' erhält ' + (free ? 'gratis ' : 'für ' + money(hotels[hotel].entry) + ' ') +
    'einen Eingang an Feld ' + field + '.')
  if (free) finishField(s)
  else if (!entrances(s).length) land(s)
}

function construct(s, hotel, count, cost) {
  const p = s.properties[hotel]
  const h = hotels[hotel]
  const player = active(s)
  const leisure = p.level === h.buildings.length
  const name = leisure ? h.leisure : count === 1 ? h.buildings[p.level] : count + ' Gebäude'
  player.cash -= cost
  p.level += count
  p.changedAt = s.turn
  if (leisure) player.stats.completed++
  else player.stats.buildings += count
  if (!cost) player.stats.freeBuilds += count
  note(s, player.name + ' baut ' + name + (cost ? ' für ' + money(cost) : ' kostenlos') + '.')
}

function permit(s, hotel, count, rng) {
  const level = s.properties[hotel].level
  const base = hotels[hotel].costs.slice(level, level + count).reduce((a, b) => a + b, 0)
  s.permit = permitFaces[die(rng) - 1]
  note(s, hotels[hotel].name + ' · ' + permitText[s.permit] + '.')
  if (s.permit === 'red') {
    active(s).stats.rejected++
    finishField(s)
    return
  }
  active(s).stats.approved++
  if (s.permit === 'double') active(s).stats.doubles++
  const amount = base * ({ green: 1, free: 0, double: 2 })[s.permit]
  s.debt = { hotel, count, amount, creditor: null }
  settle(s)
}

function stay(s, rng) {
  const hotel = s.entries[active(s).pos]
  s.nights = die(rng)
  const amount = s.nights * rate(s, hotel)
  note(s, hotels[hotel].name + ' · ' + s.nights + (s.nights === 1 ? ' Nacht' : ' Nächte') + ' für ' + money(amount) + '.')
  s.debt = { hotel, count: 0, amount, creditor: s.properties[hotel].owner }
  settle(s)
}

function bankrupt(s) {
  const player = active(s)
  player.out = true
  s.ranking.unshift(s.current)
  note(s, player.name + ' scheidet aus.')
  if (survivors(s) > 1) return nextTurn(s)
  s.phase = 'over'
  s.current = s.players.findIndex(p => !p.out)
  s.winner = s.current
  s.ranking.unshift(s.winner)
  s.endedAt = Date.now()
  note(s, active(s).name + ' gewinnt die Partie!')
}

// The debt remains intact through any number of successive auctions. A sold
// construction site cancels only its own permit, never a hotel bill.
function settle(s) {
  const player = active(s)
  const { hotel, amount, count, creditor } = s.debt
  const canceled = count > 0 && s.properties[hotel].owner !== s.current
  if (!canceled && player.cash < amount && owns(s, s.current)) {
    s.phase = 'debt'
    note(s, player.name + ' fehlen ' + money(amount - player.cash) + '.')
    return
  }
  if (canceled) {
    note(s, 'Die Baupflicht für ' + hotels[hotel].name + ' entfällt.')
  } else if (count) {
    construct(s, hotel, count, amount)
  } else {
    const paid = Math.min(amount, player.cash)
    const owner = s.players[creditor]
    player.cash -= paid
    player.stats.expenses += paid
    player.stats.highestExpense = Math.max(player.stats.highestExpense, paid)
    owner.cash += paid
    owner.stats.income += paid
    owner.stats.highestIncome = Math.max(owner.stats.highestIncome, paid)
    note(s, player.name + ' zahlt ' + money(paid) + ' an ' + owner.name + '.')
  }
  s.debt = null
  if (!player.cash && !owns(s, s.current)) bankrupt(s)
  else if (count) finishField(s)
  else s.phase = 'end'
}

function startAuction(s, hotel) {
  s.phase = 'auction'
  s.auction = { hotel, bidder: s.current, highest: 0, leader: null, passed: [s.current] }
  note(s, active(s).name + ' versteigert ' + hotels[hotel].name + '.')
  advanceAuction(s)
}

function advanceAuction(s) {
  const a = s.auction
  for (let offset = 1; offset <= s.players.length; offset++) {
    const next = (a.bidder + offset) % s.players.length
    if (next === a.leader || a.passed.includes(next) || s.players[next].out) continue
    a.bidder = next
    return
  }
  // Older saves may already be in an auction without a landing snapshot.
  s.rivalAtLanding ??= atRivalEntrance(s)
  const p = s.properties[a.hotel]
  const name = hotels[a.hotel].name
  if (a.leader === null) {
    p.owner = null
    p.level = 0
    s.entries = s.entries.map(id => id === a.hotel ? null : id)
    note(s, 'Kein Gebot. ' + name + ' geht an die Bank.')
  } else {
    const buyer = s.players[a.leader]
    buyer.cash -= a.highest
    buyer.stats.auctions++
    buyer.stats.purchases++
    active(s).cash += a.highest
    p.owner = a.leader
    note(s, buyer.name + ' ersteigert ' + name + ' für ' + money(a.highest) + '.')
  }
  p.changedAt = s.turn
  s.auction = null
  settle(s)
}

// Callers submit one option from actions(). A bid value may be raised up to
// the active bidder's cash. Resolve from the canonical option, never UI prices.
export function act(s, action, rng = Math.random) {
  const option = actions(s).find(a => a.type === action?.type &&
    Object.keys(a).every(k => k === 'amount' || a[k] === action[k]))
  if (!option) throw new Error('Diese Aktion ist jetzt nicht möglich.')
  const { type, hotel, field, count } = option
  switch (type) {
    case 'roll': move(s, rng); break
    case 'entry': place(s, hotel, field); break
    case 'buy': buy(s, hotel); break
    case 'build': permit(s, hotel, count, rng); break
    case 'freeBuild':
      construct(s, hotel, 1, 0)
      finishField(s)
      break
    case 'leisure': construct(s, hotel, 1, hotels[hotel].costs.at(-1)); break
    case 'skip':
      if (s.phase === 'yellow') land(s)
      else finishField(s)
      break
    case 'stay': stay(s, rng); break
    case 'auction': startAuction(s, hotel); break
    case 'bid': {
      const amount = action.amount
      const bidder = s.players[s.auction.bidder]
      if (!Number.isSafeInteger(amount) || amount < option.amount || amount > bidder.cash) {
        throw new Error('Gebot zu niedrig oder nicht gedeckt.')
      }
      s.auction.highest = amount
      s.auction.leader = s.auction.bidder
      note(s, bidder.name + ' bietet ' + money(amount) + '.')
      advanceAuction(s)
      break
    }
    case 'pass':
      s.auction.passed.push(s.auction.bidder)
      advanceAuction(s)
      break
    case 'end':
    case 'extra': nextTurn(s, type === 'extra'); break
  }
  return s
}
