import { chromium } from 'playwright'
import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'

const html = readFileSync('dist/index.html')
const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html;charset=utf-8')
  res.end(html)
})
await new Promise((resolve) => server.listen(0, 'localhost', resolve))
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
const errors = []
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1366, height: 768 } })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  const roll = async (n) =>
    page.evaluate((n) => {
      Math.random = () => (n - 0.5) / 6
    }, n)
  const click = async (cmd) =>
    page
      .locator('[data-do="' + cmd + '"]:visible')
      .last()
      .click()
  const phase = async (name) => page.locator('.phase-' + name).waitFor()
  const state = async () => page.evaluate(() => JSON.parse(localStorage.getItem('resort-rivals-v1')))
  const load = async (s) => {
    await page.evaluate((s) => localStorage.setItem('resort-rivals-v1', JSON.stringify(s)), s)
    await page.reload()
  }
  await page.goto('http://localhost:' + server.address().port)
  assert.equal(await page.locator('.resort').count(), 8)
  assert.equal(await page.locator('.scenery canvas').count(), 1)
  await page.locator('.resort[data-do="deed:1"]').click()
  const model = page.locator('.model-view.live canvas')
  const start = await model.screenshot()
  const bounds = await model.boundingBox()
  await page.mouse.move(bounds.x + 22, bounds.y + 70)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 125, bounds.y + 87, { steps: 3 })
  await page.mouse.up()
  assert.ok(!start.equals(await model.screenshot()), 'Dragging must rotate the model')
  await click('close')
  await click('rules')
  await click('close')
  await click('setup')
  await click('count:2')
  await page.fill('[data-name="0"]', 'Anna')
  await click('paint:0:4')
  await page.click('#start button.primary')
  assert.equal((await state()).players.length, 2)
  await roll(1)
  await click('roll')
  await phase('buy')
  await click('buy:6')
  await click('confirm:6:buy')
  await click('end')
  await page.reload()
  assert.equal((await state()).players[0].cash, 10300)
  await roll(1)
  await click('roll')
  await phase('buy')
  assert.equal((await state()).players[1].pos, 2)
  await click('skip')
  await click('end')
  await roll(2)
  await click('roll')
  await phase('build')
  await click('build:6')
  await click('plan:6:2')
  await click('permit:6:2')
  await phase('end')
  assert.equal((await state()).properties[6].level, 2)
  await click('deed:6')
  assert.equal(await page.locator('tr.current td').last().textContent(), '1.800')
  await click('close')
  const s = await state()
  Object.assign(s, { phase: 'roll', move: null, permit: null })
  s.players[0].pos = 17
  await load(s)
  await roll(1)
  await click('roll')
  await phase('yellow')
  await click('place:1')
  await phase('freeEntry')
  await click('place:3')
  await click('end')
  await roll(1)
  await click('roll')
  await phase('stay')
  await roll(6)
  await click('stay')
  await phase('end')
  assert.equal((await state()).players[0].stats.income, 1800)
  await page.setViewportSize({ width: 390, height: 844 })
  const debt = await state()
  Object.assign(debt, { phase: 'stay', nights: null })
  debt.players[1].cash = 100
  debt.properties[3].owner = 1
  debt.properties[3].level = 4
  await load(debt)
  await roll(6)
  await click('stay')
  await phase('debt')
  await click('sell:3')
  await click('confirm:3:sell')
  await phase('auction')
  await page.fill('#offer input', '2000')
  await page.click('#offer button')
  await phase('end')
  assert.equal((await state()).players[1].cash, 300)
  await load(debt)
  await roll(6)
  await click('stay')
  await phase('debt')
  await click('sell:3')
  await click('confirm:3:sell')
  await click('pass')
  await phase('over')
  await page.locator('dialog .celebrate').waitFor()
  assert.equal((await state()).winner, 0)
  await click('close')
  await click('setup')
  await click('count:4')
  await page.click('#start button.primary')
  await phase('roll')
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    const hidden = await page.evaluate(() => {
      const targets = [...document.querySelectorAll('.resort, .tile')]
      return targets
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        })
        .map((el) => el.dataset.do)
    })
    assert.deepEqual(hidden, [], 'Board targets must stay accessible at ' + width + 'px')
    if (width === 390) {
      for (let i = 0; i < 8; i++) {
        await page.locator('.resort[data-do="deed:' + i + '"]').click()
        await page.locator('.model-view.live canvas').waitFor()
        await click('close')
      }
    }
  }
  await fullGame(page)
  // Disabling WebGL still leaves every board action available.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (mode, ...args) {
      return mode === 'webgl2' ? null : original.call(this, mode, ...args)
    }
  })
  await page.reload()
  assert.equal(await page.locator('img.flat').count(), 8)
  await page.click('.resort[data-do="deed:0"]')
  await page.locator('dialog .hero img').waitFor()
  assert.deepEqual(errors, [])
  console.log('Browser smoke test passed.')
} finally {
  await browser.close()
  server.close()
}

// Play with three local participants, always investing aggressively.
// This exercises consecutive transitions and the actual controls through bankruptcy.
async function fullGame(page) {
  await page.setViewportSize({ width: 1280, height: 720 })
  const results = await page.evaluate(async () => {
    let seed = 987654321
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const $ = (selector) => document.querySelector(selector)
    const click = (cmd) => {
      const target = $(cmd.startsWith('.') || cmd.startsWith('#') ? cmd : '[data-do="' + cmd + '"]')
      if (!target) throw Error('Missing ' + cmd)
      target.click()
    }
    if ($('button[title="Ton ausschalten"]')) click('sound')
    click('setup')
    click('count:3')
    click('#start .primary')
    const tally = {}
    for (let i = 0; i < 5000; i++) {
      if ($('.tumble,.outcome')) {
        await new Promise((r) => setTimeout(r, 4))
        continue
      }
      const { phase, turn, auction } = JSON.parse(localStorage.getItem('resort-rivals-v1'))
      tally[phase] = (tally[phase] ?? 0) + 1
      if (phase === 'over') return { tally, turn, title: $('dialog').textContent }
      if (phase === 'roll' || phase === 'end') {
        if ($('.turn [data-do=parks]')) {
          click('parks')
          click('.modal-body .item')
          click('.modal-body .primary')
        } else click(phase)
      } else if (phase === 'stay') {
        click('stay')
      } else if (['buy', 'freeBuild', 'debt'].includes(phase)) {
        click('.turn .item')
        click('.modal-body .primary')
      } else if (phase === 'build') {
        click('.turn .item')
        click('.modal-body .numbers button:last-child')
        click('.modal-body .primary')
      } else if (['yellow', 'freeEntry'].includes(phase)) click('.allowed')
      else if (phase === 'auction') {
        if (auction.highest || !$('#offer input')) click('pass')
        else {
          $('#offer input').value = Math.min(+$('#offer input').max, 1500)
          click('.turn #offer button')
        }
      } else throw Error(phase)
    }
    return { tally, error: 'timeout' }
  })

  assert.equal(results.error, undefined)
  for (const phase of ['auction', 'debt', 'stay', 'freeBuild', 'build', 'yellow', 'freeEntry', 'over']) {
    assert.ok(results.tally[phase], phase + ' was not reached')
  }
  console.log('Completed match in', results.turn, 'turns.')
}
