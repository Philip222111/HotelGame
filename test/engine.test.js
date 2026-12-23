import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { act, actions, board, createGame, hotels, rate, wealth } from '../engine.js'

const game = (n = 3) => createGame(['Ari', 'Bea', 'Cem', 'Dani'].slice(0, n))
const total = values => values.reduce((sum, value) => sum + value, 0)
const choices = (s, type) => actions(s).filter(a => a.type === type)
const perform = (s, type, params = {}, face = 1) =>
  act(s, { type, ...params }, () => (face - 0.5) / 6)

// Der Spielstand darf sich durch eine unzulässige Aktion nicht verändern.
function reject(s, type, params = {}) {
  const before = structuredClone(s)
  assert.throws(() => perform(s, type, params))
  assert.deepEqual(s, before)
}

function own(s, hotel, owner, level = 0) {
  Object.assign(s.properties[hotel], { owner, level })
}

function land(s, field, die = 1) {
  s.players[s.current].pos = (field - die + board.length) % board.length
  perform(s, 'roll', {}, die)
  assert.equal(s.players[s.current].pos, field)
}

describe('Spielmaterial und Start', () => {
  test('Die Partie benötigt zwei bis vier Namen', () => {
    for (const names of [[], ['A'], ['A', '  '], ['A', 'B', 'C', 'D', 'E']]) {
      assert.throws(() => createGame(names))
    }
  })

  test('Unerwartete Phasen aus ungültigen Spielständen werden zurückgewiesen', () => {
    const s = game()
    s.phase = 'unbekannt'
    assert.throws(() => actions(s))
  })

  test('Alle Spielenden starten gleich und die Bank hält sämtliche Urkunden', () => {
    for (const n of [2, 3, 4]) {
      const s = game(n)
      assert.equal(s.players.length, n)
      assert.equal(s.current, 0)
      assert.equal(s.phase, 'roll')
      assert.equal(s.turn, 1)
      assert.equal(s.round, 1)
      for (const [index, player] of s.players.entries()) {
        assert.equal(player.cash, 12_000)
        assert.equal(player.pos, 0)
        assert.equal(player.out, false)
        assert.equal(wealth(s, index), player.cash)
      }
      assert.equal(s.properties.length, 8)
      assert.ok(s.properties.every(p => p.owner === null && p.level === 0))
      assert.equal(s.entries.length, board.length)
      assert.ok(s.entries.every(e => e === null))
      assert.deepEqual(actions(s).map(a => a.type), ['roll'])
    }
  })

  test('Für jedes Hotel sind Kauf, Ausbau, Freizeit und Eingänge möglich', () => {
    assert.equal(hotels.length, 8)
    assert.deepEqual(hotels.map(h => h.buildings.length), [4, 5, 3, 3, 1, 4, 5, 3])
    assert.equal(new Set(hotels.map(h => h.name)).size, 8)
    for (const [id, h] of hotels.entries()) {
      assert.ok(h.leisure && h.location && h.buildings.every(Boolean))
      assert.equal(h.costs.length, h.buildings.length + 1)
      assert.equal(h.rates.length, h.costs.length)
      assert.ok([h.price, h.buyback, h.entry, ...h.costs, ...h.rates].every(x => x > 0))
      assert.ok(h.rates.every((x, i) => i === 0 || x > h.rates[i - 1]))
      assert.ok(board.some(f => f.type === 'buy' && f.adjacent.includes(id)))
      assert.ok(board.some(f => f.allowed.includes(id)))
    }
    assert.ok(board.every(f => f.allowed.every(id => f.adjacent.includes(id))))
    assert.ok(board.some(f => f.allowed.length > 1))
    assert.ok(board.filter(f => f.allowed.length).length >= 30)
    assert.equal(board.filter(f => f.line === 'red').length, 1)
    assert.equal(board.filter(f => f.line === 'yellow').length, 1)
  })
})

describe('Zugfolge und Sonderlinien', () => {
  test('Besetzte Zielfelder werden übersprungen, nur das Endfeld zählt', () => {
    const s = game(4)
    s.players[1].pos = 1
    s.players[2].pos = 2
    s.players[3].pos = 3
    perform(s, 'roll')
    assert.equal(s.players[0].pos, 4)
    assert.equal(s.move, 1)
    assert.equal(s.phase, 'buy')
    assert.deepEqual(choices(s, 'buy').map(a => a.hotel).sort(), [4, 6])
    reject(s, 'end')
    perform(s, 'skip')
    perform(s, 'end')
    assert.equal(s.current, 1)
    assert.equal(s.turn, 2)
    assert.equal(s.phase, 'roll')
  })

  test('Auch eine übersprungene Einkommenslinie zählt, im Duell entfällt die Auszahlung', () => {
    for (const n of [2, 3]) {
      const s = game(n)
      s.players[0].pos = board.length - 2
      s.players[1].pos = board.length - 1
      perform(s, 'roll', {}, n === 2 ? 2 : 1)
      assert.equal(s.players[0].pos, n === 2 ? 0 : 1)
      assert.equal(s.players[0].cash, n === 2 ? 12_000 : 14_000)
      assert.equal(s.players[0].stats.laps, 1)
    }
  })

  test('Eine Bewegungssechs erlaubt einen freiwilligen weiteren Zug', () => {
    for (const action of ['extra', 'end']) {
      const s = game()
      perform(s, 'roll', {}, 6)
      assert.equal(s.phase, 'buy')
      reject(s, 'extra')
      perform(s, 'skip')
      assert.equal(choices(s, 'extra').length, 1)
      perform(s, action)
      assert.equal(s.current, action === 'extra' ? 0 : 1)
      assert.equal(s.phase, 'roll')
      assert.equal(s.turn, 2)
      assert.equal(s.players[0].stats.turns, 1)
    }
  })
})

describe('Grundstücke und Übernahmen', () => {
  test('Ein Kauf mit dem letzten Dollar lässt den neuen Eigentümer im Spiel', () => {
    const s = game()
    s.players[0].cash = hotels[6].price
    land(s, 1)
    perform(s, 'buy', { hotel: 6 })
    assert.equal(s.players[0].cash, 0)
    assert.equal(s.players[0].out, false)
    assert.equal(rate(s, 6), 0)
    assert.equal(wealth(s, 0), hotels[6].price)
    perform(s, 'end')
    assert.equal(s.current, 1)
  })

  test('Nur ein angrenzendes Grundstück darf zum Listenpreis gekauft werden', () => {
    const s = game()
    land(s, 4)
    reject(s, 'buy', { hotel: 0 })
    perform(s, 'buy', { hotel: 6 })
    assert.equal(s.players[0].cash, 12_000 - hotels[6].price)
    assert.equal(s.properties[6].owner, 0)
    assert.equal(s.properties[6].level, 0)
    assert.equal(s.players[0].stats.purchases, 1)
    assert.equal(s.phase, 'end')
    reject(s, 'buy', { hotel: 4 })
    reject(s, 'build', { hotel: 6, count: 1 })
  })

  test('Rückkauf zahlt direkt an den bisherigen Eigentümer und bebauter Grund ist geschützt', () => {
    const s = game()
    own(s, 6, 1)
    own(s, 4, 2, 1)
    land(s, 4)
    reject(s, 'buy', { hotel: 4 })
    perform(s, 'buy', { hotel: 6 })
    assert.equal(s.properties[6].owner, 0)
    assert.equal(s.players[0].cash, 12_000 - hotels[6].buyback)
    assert.equal(s.players[1].cash, 12_000 + hotels[6].buyback)
  })

  test('Fehlt das Geld für einen Kauf, entfällt die Kaufaktion', () => {
    const s = game()
    s.players[0].cash = hotels[6].price - 1
    land(s, 1)
    assert.equal(s.phase, 'end')
    reject(s, 'buy', { hotel: 6 })
    reject(s, 'extra')
  })
})

describe('Bau und Freizeit', () => {
  for (const [face, permit, factor] of [
    [1, 'green', 1], [2, 'green', 1], [3, 'green', 1],
    [4, 'red', 0], [5, 'free', 0], [6, 'double', 2]
  ]) {
    test('Bauwürfelseite ' + face + ' gilt für alle beantragten Gebäude', () => {
      const s = game()
      s.players[0].cash = 50_000
      own(s, 0, 0, 1)
      own(s, 1, 1)
      land(s, 3)
      assert.equal(s.phase, 'build')
      reject(s, 'build', { hotel: 1, count: 1 })
      for (const count of [0, -1, 1.5, 4]) reject(s, 'build', { hotel: 0, count })
      perform(s, 'build', { hotel: 0, count: 3 }, face)
      const { cash, stats } = s.players[0]
      assert.equal(s.permit, permit)
      assert.equal(cash, 50_000 - factor * total(hotels[0].costs.slice(1, 4)))
      assert.equal(s.properties[0].level, permit === 'red' ? 1 : 4)
      assert.equal(stats.buildings, permit === 'red' ? 0 : 3)
      assert.equal(stats.freeBuilds, permit === 'free' ? 3 : 0)
      assert.equal(stats.approved, permit === 'red' ? 0 : 1)
      assert.equal(stats.rejected, permit === 'red' ? 1 : 0)
      assert.equal(stats.doubles, permit === 'double' ? 1 : 0)
      assert.equal(s.phase, 'end')
      reject(s, 'leisure', { hotel: 0 })
    })
  }

  test('Mehrere Freizeiteinrichtungen ohne Bauwürfel, erst ab dem Folgezug', () => {
    const s = game()
    own(s, 4, 0, 1)
    own(s, 7, 0, 3)
    own(s, 2, 0, 2)
    reject(s, 'leisure', { hotel: 2 })
    perform(s, 'leisure', { hotel: 4 })
    reject(s, 'leisure', { hotel: 4 })
    perform(s, 'leisure', { hotel: 7 })
    assert.equal(s.players[0].cash, 12_000 - hotels[4].costs.at(-1) - hotels[7].costs.at(-1))
    assert.equal(s.players[0].stats.completed, 2)
    assert.equal(s.phase, 'roll')
    assert.equal(rate(s, 7), hotels[7].rates.at(-1))
    land(s, 3, 6)
    perform(s, 'build', { hotel: 2, count: 1 }, 5)
    reject(s, 'leisure', { hotel: 2 })
    perform(s, 'extra')
    perform(s, 'leisure', { hotel: 2 })
    assert.equal(s.properties[2].level, 4)
  })

  test('Ein Gratisgebäude ist auch als Hauptgebäude oder Freizeiteinrichtung zulässig', () => {
    for (const level of [0, 1]) {
      const s = game()
      own(s, 4, 0, level)
      own(s, 2, 0)
      s.players[0].cash = 1
      land(s, 5)
      perform(s, 'freeBuild', { hotel: 4 })
      assert.equal(s.properties[4].level, level + 1)
      assert.equal(s.players[0].cash, 1)
      assert.equal(s.players[0].stats.freeBuilds, 1)
      assert.equal(s.phase, 'end')
      reject(s, 'freeBuild', { hotel: 2 })
    }
  })

  test('Ohne geeignetes Grundstück verfallen Bau- und Bonusfelder', () => {
    for (const field of [3, 5, 8]) {
      const s = game()
      land(s, field)
      assert.equal(s.phase, 'end')
    }
  })
})

describe('Hoteleingänge', () => {
  test('Das Gesamtvermögen umfasst Grundstück, Bauten und Eingänge zum Listenpreis', () => {
    const s = game()
    own(s, 4, 0, 2)
    own(s, 6, 1, 1)
    s.entries[6] = 4
    s.entries[7] = 4
    s.entries[1] = 6
    const h = hotels[4]
    assert.equal(wealth(s, 0), 12_000 + h.price + total(h.costs) + 2 * h.entry)
  })

  test('Gelb erlaubt pro bebautem Hotel einen Kauf, anschließend gilt der Gratisbonus zusätzlich', () => {
    const s = game()
    own(s, 0, 0, 1)
    own(s, 4, 0, 1)
    own(s, 1, 0)
    own(s, 7, 1, 2)
    s.players[1].pos = 17
    // Der Wurf endet zunächst auf 17. Erst beim Überspringen zählt die Linie.
    s.players[0].pos = 16
    perform(s, 'roll')
    assert.equal(s.players[0].pos, 18)
    assert.equal(s.phase, 'yellow')
    assert.deepEqual([...new Set(choices(s, 'entry').map(a => a.hotel))].sort(), [0, 4])
    const first = choices(s, 'entry').find(a => a.hotel === 0)
    act(s, first)
    assert.equal(s.entries[first.field], 0)
    assert.ok(choices(s, 'entry').every(a => a.hotel === 4))
    act(s, choices(s, 'entry')[0])
    assert.equal(s.phase, 'freeEntry')
    assert.equal(s.players[0].cash, 12_000 - hotels[0].entry - hotels[4].entry)
    reject(s, 'entry', { hotel: 0, field: first.field })
    act(s, choices(s, 'entry').find(a => a.hotel === 0))
    assert.equal(s.players[0].cash, 12_000 - hotels[0].entry - hotels[4].entry)
    assert.equal(s.players[0].stats.entries, 3)
    assert.equal(s.phase, 'end')
  })

  test('Wer nach der gelben Linie auf Eingänge verzichtet, behält die Zielfeldaktion', () => {
    const s = game()
    own(s, 4, 0, 1)
    land(s, 20, 3)
    assert.equal(s.phase, 'yellow')
    perform(s, 'skip')
    assert.equal(s.players[0].cash, 12_000)
    assert.equal(s.phase, 'buy')
    perform(s, 'buy', { hotel: 5 })
    assert.equal(s.players[0].cash, 12_000 - hotels[5].price)
  })

  test('Eine geteilte Kante kann nur von einem Hotel belegt werden', () => {
    const s = game()
    const field = board.findIndex(f => f.allowed.length > 1)
    const [a, b] = board[field].allowed
    own(s, a, 0, 1)
    own(s, b, 0, 1)
    land(s, 18)
    reject(s, 'entry', { hotel: a, field: 0 })
    reject(s, 'entry', { hotel: a, field: board.findIndex(f => f.allowed.length && !f.allowed.includes(a)) })
    perform(s, 'entry', { hotel: a, field })
    reject(s, 'entry', { hotel: b, field })
    assert.equal(s.entries[field], a)
  })

  test('Nach 30 Eingängen sind auch keine Gratiseingänge mehr verfügbar', () => {
    const s = game()
    hotels.forEach((_, i) => own(s, i, 0, 1))
    let placed = 0
    for (const [field, f] of board.entries()) {
      if (f.allowed.length && placed < 30) {
        s.entries[field] = f.allowed[0]
        placed++
      }
    }
    assert.equal(placed, 30)
    land(s, 18)
    assert.equal(s.phase, 'end')
  })
})

function reservation({ n = 3, cash = 12_000, move = 1 } = {}) {
  const s = game(n)
  own(s, 0, 1, 3)
  const field = board.findIndex(f => f.allowed.includes(0))
  s.entries[field] = 0
  s.players[0].cash = cash
  land(s, field, move)
  while (choices(s, 'skip').length) perform(s, 'skip')
  assert.equal(s.phase, 'stay')
  return s
}

describe('Übernachtung', () => {
  test('Ein eigener Eingang löst durch eine spätere Auktion keine Übernachtung aus', () => {
    const s = game(2)
    own(s, 6, 0, 1)
    s.entries[3] = 6
    s.players[0].cash = 100
    land(s, 3)
    perform(s, 'build', { hotel: 6, count: 1 })
    perform(s, 'auction', { hotel: 6 })
    const legacy = JSON.parse(JSON.stringify(s))
    delete legacy.rivalAtLanding
    for (const state of [s, legacy]) {
      perform(state, 'bid', { amount: 900 })
      assert.equal(state.properties[6].owner, 1)
      assert.equal(state.entries[3], 6)
      assert.equal(state.phase, 'end')
      assert.equal(state.players[0].cash, 1000)
    }
  })

  test('Beim fremden Eingang bleibt die Übernachtung auch nach einer Bauauktion fällig', () => {
    const s = game(2)
    own(s, 6, 1, 1)
    own(s, 4, 0)
    s.entries[3] = 6
    s.players[0].cash = 100
    land(s, 3)
    perform(s, 'build', { hotel: 4, count: 1 })
    perform(s, 'auction', { hotel: 4 })
    perform(s, 'bid', { amount: 900 })
    assert.equal(s.phase, 'stay')
    perform(s, 'stay')
    assert.equal(s.players[0].cash, 1000 - hotels[6].rates[0])
    assert.equal(s.phase, 'end')
  })

  test('Erst das Zielfeld, dann die verpflichtende Übernachtung', () => {
    const s = game()
    const field = board.findIndex(f => f.type === 'buy' && f.allowed.length > 1)
    const [a, b] = board[field].allowed
    own(s, a, 1, 1)
    s.entries[field] = a
    land(s, field)
    assert.equal(s.phase, 'buy')
    delete s.rivalAtLanding // Altspielstand vor Abschluss der Feldaktion
    perform(s, 'buy', { hotel: b })
    assert.equal(s.phase, 'stay')
    reject(s, 'end')
    reject(s, 'skip')
    perform(s, 'stay')
    assert.equal(s.players[0].cash, 12_000 - hotels[b].price - hotels[a].rates[0])
  })

  test('Fünf Nächte in Abyssara auf Stufe 3 kosten 4.000 $', () => {
    const s = reservation()
    perform(s, 'stay', {}, 5)
    assert.equal(s.nights, 5)
    assert.equal(s.phase, 'end')
    assert.equal(s.players[0].cash, 8_000)
    assert.equal(s.players[1].cash, 16_000)
    assert.equal(s.players[0].stats.expenses, 4_000)
    assert.equal(s.players[0].stats.highestExpense, 4_000)
    assert.equal(s.players[1].stats.income, 4_000)
    assert.equal(s.players[1].stats.highestIncome, 4_000)
  })

  test('Nur der Bewegungswürfel entscheidet über den Extrazug', () => {
    for (const [move, nights] of [[1, 6], [6, 2]]) {
      const s = reservation({ move })
      perform(s, 'stay', {}, nights)
      assert.equal(choices(s, 'extra').length, Number(move === 6))
    }
  })

  test('Beim Vorbeiziehen und beim eigenen Hotel entsteht keine Rechnung', () => {
    for (const [owner, advance] of [[1, 1], [0, 0]]) {
      const s = game()
      own(s, 6, owner, 1)
      s.entries[1] = 6
      perform(s, 'roll', {}, 1 + advance)
      if (choices(s, 'skip').length) perform(s, 'skip')
      assert.equal(s.phase, 'end')
      assert.equal(s.players[0].cash, 12_000)
    }
  })
})

describe('Schulden, Auktionen und Ausscheiden', () => {
  test('Ein erfolglos versteigertes Baugrundstück hebt die Baupflicht ebenfalls auf', () => {
    const s = game(2)
    own(s, 6, 0)
    s.players[0].cash = 1
    land(s, 3)
    perform(s, 'build', { hotel: 6, count: 2 })
    assert.equal(s.phase, 'debt')
    perform(s, 'auction', { hotel: 6 })
    perform(s, 'pass')
    assert.equal(s.debt, null)
    assert.equal(s.properties[6].owner, null)
    assert.equal(s.players[0].cash, 1)
    assert.equal(s.phase, 'end')
  })

  test('Ausgeschiedene dürfen weder bieten noch einen Zug blockieren', () => {
    const s = reservation({ n: 4, cash: 10 })
    own(s, 6, 0)
    s.players[2].out = true
    s.players[2].cash = 0
    s.ranking = [2]
    perform(s, 'stay')
    perform(s, 'auction', { hotel: 6 })
    perform(s, 'bid', { amount: 900 })
    assert.equal(s.auction.bidder, 3)
    perform(s, 'pass')
    assert.equal(s.phase, 'end')
    assert.equal(s.properties[6].owner, 1)
    assert.equal(s.players[0].cash, 110)
    perform(s, 'end')
    assert.equal(s.current, 1)
    land(s, 3)
    perform(s, 'skip')
    perform(s, 'end')
    assert.equal(s.current, 3)
  })

  test('Bei zu wenig Geld muss versteigert werden und das Höchstgebot erhält die ganze Anlage', () => {
    const s = reservation({ cash: 500 })
    const field = board.findIndex(f => f.allowed.includes(4))
    own(s, 4, 0, 2)
    s.entries[field] = 4
    perform(s, 'stay', {}, 5)
    assert.equal(s.phase, 'debt')
    assert.equal(s.debt.amount, 4000)
    reject(s, 'end')
    reject(s, 'auction', { hotel: 0 })
    perform(s, 'auction', { hotel: 4 })
    assert.equal(s.auction.bidder, 1)
    for (const amount of [0, -1, 12_001, 1.5, NaN]) reject(s, 'bid', { amount })
    perform(s, 'bid', { amount: 1 })
    assert.equal(s.auction.bidder, 2)
    reject(s, 'bid', { amount: 1 })
    perform(s, 'bid', { amount: 4000 })
    assert.equal(s.auction.bidder, 1)
    perform(s, 'pass')
    assert.equal(s.phase, 'end')
    assert.equal(s.debt, null)
    assert.equal(s.auction, null)
    assert.deepEqual(s.players.map(p => p.cash), [500, 16_000, 8000])
    assert.equal(s.properties[4].owner, 2)
    assert.equal(s.properties[4].level, 2)
    assert.equal(s.entries[field], 4)
    assert.equal(s.players[2].stats.auctions, 1)
  })

  test('Ohne Gebot fällt das Grundstück leer an die Bank und weitere Verkäufe sind möglich', () => {
    const s = reservation({ n: 2, cash: 100 })
    own(s, 1, 0)
    own(s, 2, 0, 4)
    own(s, 3, 0)
    const fields = board.flatMap((f, i) => f.allowed.includes(2) && s.entries[i] === null ? [i] : [])
    for (const i of fields) s.entries[i] = 2
    perform(s, 'stay', {}, 2)
    perform(s, 'auction', { hotel: 2 })
    perform(s, 'pass')
    assert.equal(s.phase, 'debt')
    assert.equal(s.properties[2].owner, null)
    assert.equal(s.properties[2].level, 0)
    assert.ok(fields.every(i => s.entries[i] === null))
    assert.ok(s.entries.includes(0))
    assert.equal(s.players[0].cash, 100)
    perform(s, 'auction', { hotel: 1 })
    perform(s, 'bid', { amount: 1000 })
    assert.equal(s.phase, 'debt')
    perform(s, 'auction', { hotel: 3 })
    perform(s, 'bid', { amount: 700 })
    assert.equal(s.phase, 'end')
    assert.deepEqual(s.players.map(p => p.cash), [200, 11_900])
  })

  test('Nur der Verkauf des Baugrundstücks selbst hebt die Baupflicht auf', () => {
    for (const sale of [4, 6]) {
      const s = game(2)
      own(s, 4, 0)
      own(s, 6, 0)
      const cost = hotels[4].costs[0]
      s.players[0].cash = cost
      land(s, 3)
      perform(s, 'build', { hotel: 4, count: 1 }, 6)
      assert.equal(s.debt.amount, 2 * cost)
      assert.equal(s.properties[4].level, 0)
      perform(s, 'auction', { hotel: sale })
      perform(s, 'bid', { amount: cost + 1 })
      assert.equal(s.phase, 'end')
      assert.equal(s.properties[sale].owner, 1)
      assert.equal(s.properties[4].level, sale === 4 ? 0 : 1)
      assert.equal(s.players[0].cash, sale === 4 ? 2 * cost + 1 : 1)
    }
  })

  test('Ohne weitere Immobilien erhält der Gläubiger das Restgeld und der nächste Spieler übernimmt', () => {
    const s = reservation({ cash: 99 })
    perform(s, 'stay')
    assert.equal(s.players[0].out, true)
    assert.equal(s.players[0].cash, 0)
    assert.equal(s.players[1].cash, 12_099)
    assert.equal(s.current, 1)
    assert.equal(s.phase, 'roll')
    s.players[2].pos = 12
    land(s, 0)
    assert.equal(s.players[1].cash, 12_099)
    perform(s, 'end')
    assert.equal(s.current, 2)
    land(s, 3)
    perform(s, 'end')
    assert.equal(s.current, 1)
  })

  test('Auch ohne Restschuld scheidet aus, wer weder Geld noch Besitz hat', () => {
    const s = reservation({ n: 2, cash: 800 })
    perform(s, 'stay')
    assert.equal(s.players[0].out, true)
    assert.equal(s.phase, 'over')
    assert.equal(s.winner, 1)
    assert.deepEqual(s.ranking, [1, 0])
    assert.deepEqual(actions(s), [])
    reject(s, 'roll')
  })
})

// Wiederholbare vollständige Partien, ausschließlich über angebotene Aktionen.
// Alle Personen kaufen, bauen und bieten nach derselben einfachen Strategie.
function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

function choose(s, rng) {
  const legal = actions(s)
  const affordable = legal.filter(a => {
    if (a.type !== 'build') return true
    const start = s.properties[a.hotel].level
    return total(hotels[a.hotel].costs.slice(start, start + a.count)) <= s.players[s.current].cash
  })
  const preferred = affordable.filter(a => !['skip', 'pass', 'end'].includes(a.type))
  const pool = preferred.length ? preferred : affordable
  const picked = pool[Math.floor(rng() * pool.length)]
  assert.ok(picked, 'Keine Aktion in Phase ' + s.phase)
  if (picked.type !== 'bid') return picked
  const budget = Math.min(s.players[s.auction.bidder].cash, hotels[s.auction.hotel].price)
  return budget < picked.amount ? { type: 'pass' } : { type: 'bid', amount: budget }
}

function checkState(s) {
  assert.ok(s.players.every(p => Number.isInteger(p.cash) && p.cash >= 0))
  const positions = s.players.filter(p => !p.out && p.pos !== 0).map(p => p.pos)
  assert.equal(positions.length, new Set(positions).size)
  assert.ok(s.entries.filter(id => id !== null).length <= 30)
  for (const [field, id] of s.entries.entries()) {
    if (id === null) continue
    assert.ok(board[field].allowed.includes(id))
    assert.ok(s.properties[id].level >= 1)
  }
  for (const [id, property] of s.properties.entries()) {
    assert.ok(property.level >= 0 && property.level <= hotels[id].costs.length)
    if (property.owner === null) assert.equal(property.level, 0)
    else assert.equal(s.players[property.owner].out, false)
  }
}

function simulate(n, seed, phases) {
  let s = game(n)
  const rng = randomSource(seed)
  for (let step = 0; step < 5000 && s.phase !== 'over'; step++) {
    phases.add(s.phase)
    if (step % 11 === 0) s = JSON.parse(JSON.stringify(s))
    act(s, choose(s, rng), rng)
    checkState(s)
  }
  assert.equal(s.phase, 'over', 'Kein Spielende mit Startwert ' + seed)
  assert.equal(s.ranking.length, n)
  assert.equal(new Set(s.ranking).size, n)
  assert.equal(s.winner, s.ranking[0])
  assert.deepEqual(s.players.filter(p => !p.out), [s.players[s.winner]])
  assert.ok(s.endedAt >= s.startedAt)
}

describe('Komplette Partien mit Zwischenspeichern', () => {
  for (const n of [2, 3, 4]) {
    test(n + ' Personen spielen bis zur letzten zahlungsfähigen Person', () => {
      const phases = new Set()
      for (let i = 1; i <= 10; i++) simulate(n, i * 713, phases)
      assert.deepEqual(phases, new Set([
        'roll', 'yellow', 'buy', 'build', 'freeBuild', 'freeEntry', 'stay', 'debt', 'auction', 'end'
      ]))
    })
  }
})
