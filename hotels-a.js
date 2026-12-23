import * as THREE from 'three'
import { group, box, cyl, palm } from './kit.js'

const gold = '#ffaf15',
  sun = '#ffdf51',
  honey = '#ffad30',
  pearl = '#fff9eb',
  snow = '#f8ffff'
const poolBlue = '#04e2ec',
  blue = '#037ddd',
  indigo = '#15318c',
  emerald = '#007880'
const tau = Math.PI * 2
const sides = [-1, 1]

function object(g, color, geo, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color }))
  m.position.set(x, y, z)
  g.add(m)
  return m
}

// Low-poly boulders, finials and flower heads.
function gem(g, c, x, y, z, w, h = w, d = w) {
  const m = object(g, c, new THREE.DodecahedronGeometry(1), x, y, z)
  m.scale.set(w, h, d)
  return m
}

function disc(g, c, x, y, z, r, depth, h, n = 24) {
  const m = cyl(g, c, x, y, z, r, r, h, n)
  m.scale.z = depth / r
  return m
}

function tube(g, c, r, pts, n = 6) {
  const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)))
  return object(g, c, new THREE.TubeGeometry(path, n, r, 5))
}

function lathe(g, c, pts, n = 20) {
  return object(
    g,
    c,
    new THREE.LatheGeometry(
      pts.map((p) => new THREE.Vector2(...p)),
      n,
    ),
  )
}

// A different coastline for each model. Adjacent rings use the same radial
// profile so sand, cliff and water layers follow the same inlets.
function island(g, seed, colors, heights, w = 4.76, d = 3.12) {
  const n = 36
  function coast(i, y, factor) {
    const t = (i * tau) / n
    const r = factor * (1 + 0.052 * Math.sin(5 * t + seed) + 0.029 * Math.sin(11 * t - seed))
    return [Math.sin(t) * w * r, y, Math.cos(t) * d * r]
  }
  let y = 0,
    radius = 0.88
  heights.forEach(([height, scale], j) => {
    const points = []
    for (let i = 0; i < n; i++) {
      const a = coast(i, y, radius),
        b = coast(i + 1, y, radius)
      const c = coast(i + 1, height, scale),
        d = coast(i, height, scale)
      points.push(...a, ...b, ...c, ...a, ...c, ...d)
      if (j === 0) points.push(0, 0, 0, ...b, ...a)
      if (j === heights.length - 1) points.push(0, height, 0, ...d, ...c)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geo.computeVertexNormals()
    object(g, colors[j], geo)
    y = height
    radius = scale
  })
}

function steps(g, x, y, z, w, h, d, color, n = 5) {
  for (let i = 0; i < n; i++) {
    const height = (h * (i + 1)) / n
    box(g, color, x, y + height / 2, z - ((i + 0.5) * d) / n, w - i * 0.055, height, d / n + 0.02)
  }
}

function pool(g, x, y, z, w, d, trim = snow) {
  disc(g, trim, x, y, z, w, d, 0.16)
  disc(g, '#009ad3', x, y + 0.09, z, w - 0.1, d - 0.1, 0.06)
  disc(g, poolBlue, x, y + 0.132, z, w - 0.19, d - 0.175, 0.04)
  for (const i of [0, 1])
    disc(
      g,
      '#94fffb',
      x - w * (0.28 + i * 0.22),
      y + 0.16,
      z + i * d * 0.16,
      w * (0.17 - i * 0.09),
      0.045,
      0.01,
      8,
    )
}

// Facades use nested ogee arches. Give each arch a few centimetres of
// relief so doorways are readable from an elevated view.
function arch(g, c, x, y, z, w, h, depth = 0.08, round = false) {
  const shape = new THREE.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(-w / 2, h * 0.56)
  if (round) {
    shape.bezierCurveTo(-w / 2, 1.15 * h, w / 2, 1.15 * h, w / 2, h * 0.56)
  } else {
    shape.bezierCurveTo(-w / 2, h * 0.79, -w * 0.19, h * 0.88, 0, h)
    shape.bezierCurveTo(w * 0.19, h * 0.88, w / 2, h * 0.79, w / 2, h * 0.56)
  }
  shape.lineTo(w / 2, 0)
  shape.closePath()
  return object(
    g,
    c,
    new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 3, bevelEnabled: false }),
    x,
    y,
    z,
  )
}

function arcades(g, x, y, z, r, h, n, c, w) {
  for (let i = 0; i < n; i++) {
    const face = group(g, x, y, z, (tau * i) / n)
    arch(face, c, 0, 0, r - 0.055, w, h, 0.075)
  }
}

function blossoms(g, x, y, z, s) {
  gem(g, '#04964c', x, y, z, s * 1.3, s, s)
  for (const sign of sides)
    gem(g, sign > 0 ? '#ff3a93' : '#ff81ba', x + sign * s * 0.44, y + 0.52 * s, z + 0.36 * s, s * 0.68)
}

function coral(g, x, z, s, color) {
  const p = group(g, x, 0.32, z, -0.33)
  p.scale.setScalar(s)
  for (const side of [-1, 0, 1]) {
    const h = side ? 0.65 + side * 0.12 : 0.96
    tube(
      p,
      color,
      0.095,
      [
        [0, 0, 0],
        [side * 0.29, 0.28, 0],
        [side * 0.34, h, 0],
      ],
      4,
    )
    gem(p, color, side * 0.34, h, 0, 0.11)
  }
}

function aquarium(g, x, z, scale) {
  const p = group(g, x, 0.36, z)
  p.scale.setScalar(scale)
  cyl(p, '#229dcc', 0, 0.33, 0, 2.13, 2.22, 0.68)
  cyl(p, snow, 0, 0.75, 0, 2.11, 2.27, 0.3)
  cyl(p, indigo, 0, 1.84, 0, 1.99, 1.99, 2.04)
  cyl(p, honey, 0, 1.9, 0, 2.01, 2.01, 1.14)
  for (let i = 0; i < 8; i++) {
    const r = group(p, 0, 0, 0, (tau * i) / 8)
    box(r, '#d7fbff', 0, 1.86, 2.02, 0.22, 2.12, 0.22)
    box(r, '#75371e', 0.77, 1.87, 1.87, 0.07, 1.2, 0.09)
  }
  cyl(p, '#03fbe6', 0, 2.55, 0, 2.16, 2.14, 0.14)
  cyl(p, snow, 0, 2.8, 0, 2.16, 2.23, 0.36)
  const dome = group(p, 0, 2.95, 0)
  const curve = (t) => [2.04 * Math.cos(t), 2.1 * Math.sin(t)]
  // Bands of progressively lighter water towards the top of the glass.
  for (const [from, to, color] of [
    [0, 0.23, '#0058b9'],
    [0.23, 0.68, blue],
    [0.68, 1.1, '#00bef3'],
    [1.1, Math.PI / 2, '#4efbfc'],
  ]) {
    const profile = Array.from({ length: 3 }, (_, i) => curve(from + ((to - from) * i) / 2))
    lathe(dome, color, profile, 24)
  }
  for (let i = 0; i < 8; i++) {
    const rib = group(dome, 0, 0, 0, (tau * (i + 0.5)) / 8)
    const points = Array.from({ length: 6 }, (_, j) => {
      const [r, y] = curve((j * Math.PI) / 10)
      return [0, y, r]
    })
    tube(rib, pearl, 0.075, points, 6)
  }
  // White specular streaks embedded in the blue dome.
  for (const angle of [-0.98, 0.56, 2.13]) {
    const pane = group(dome, 0, 0, 0, angle)
    tube(
      pane,
      snow,
      0.06,
      [
        [0, 1, 1.8],
        [0, 1.26, 1.64],
        [0, 1.48, 1.457],
      ],
      4,
    )
  }
  if (scale > 1) {
    for (const [x, y] of [
      [-0.23, 1.17],
      [0.21, 0.86],
      [-0.22, 0.61],
    ]) {
      const fish = group(dome, x, y, Math.sqrt(4.23 - x * x - y * y * 0.94))
      fish.rotation.x = -y * 0.51
      gem(fish, sun, 0, 0, 0, 0.195, 0.096, 0.09)
      cyl(fish, gold, 0.196, 0, 0, 0.108, 0.012, 0.138, 4).rotation.z = -Math.PI / 2
    }
  }
  cyl(p, snow, 0, 5, 0, 0.43, 0.68, 0.18, 16)
  cyl(p, gold, 0, 5.19, 0, 0.16, 0.49, 0.24, 16)
  cyl(p, sun, 0, 5.55, 0, 0.02, 0.13, 0.62, 8)
}

function abyssara(g) {
  island(
    g,
    0.5,
    ['#00778e', '#4bf2ea', '#ffdc9b'],
    [
      [0.12, 1],
      [0.2, 0.985],
      [0.39, 0.92],
    ],
  )
  aquarium(g, 0, -0.88, 1.11)
  for (const sign of sides) {
    const x = sign * 3.15
    aquarium(g, x, 0.15, 0.66)
    const bridge = group(g, sign * 1.78, 1.89, 0.84, sign * 0.18)
    cyl(bridge, '#04cdef', 0, 0, 0, 0.47, 0.47, 2.3, 14).rotation.z = Math.PI / 2
    for (const v of [-0.62, 0, 0.62])
      cyl(bridge, snow, v, 0, 0, 0.54, 0.54, 0.16, 14).rotation.z = Math.PI / 2
    box(bridge, '#1d5786', 0, -0.48, 0, 2.32, 0.18, 0.9)
  }
  arch(g, snow, 0, 0.87, 1.1, 2.68, 2.94, 0.61, true)
  arch(g, indigo, 0, 0.87, 1.72, 2.16, 2.55, 0.07, true)
  arch(g, honey, 0, 0.87, 1.8, 1.78, 2.27, 0.06, true)
  box(g, '#943318', 0, 1.95, 1.88, 0.1, 2.16, 0.08)
  disc(g, gold, 0, 2.35, 1.8, 1.05, 0.39, 0.14, 16)
  steps(g, 0, 0.39, 2.58, 2.3, 0.62, 0.84, pearl)
  pool(g, -0.13, 0.4, 2.66, 1.65, 0.74)
  for (const s of sides) {
    coral(g, 2.74 * s, 1.76, 1.2, '#ff3386')
    coral(g, 3.54 * s, 1.31, 0.83, '#aa43fa')
    coral(g, 1.91 * s, 2.12, 0.7, '#ff6956')
    for (let i = 0; i < 3; i++)
      gem(
        g,
        ['#097492', '#4db89b', '#345b94'][i],
        s * (1.95 + i * 0.59),
        0.42,
        2.41 - 0.23 * i,
        0.42,
        0.34,
        0.4,
      )
    palm(g, 3.57 * s, 0.33, -0.94, 1.03)
  }
}

// Curved, ribbed gilded cupolas.
const onion = [
  [0.71, 0],
  [0.9, 0.12],
  [1, 0.36],
  [0.98, 0.57],
  [0.84, 0.79],
  [0.52, 1.02],
  [0.18, 1.2],
  [0.018, 1.37],
]
function cupola(g, x, y, z, r, ribs) {
  const p = group(g, x, y, z)
  p.scale.setScalar(r)
  cyl(p, '#d86610', 0, 0.02, 0, 0.92, 0.91, 0.14, 16)
  lathe(p, gold, onion, ribs ? 24 : 12)
  if (ribs) {
    for (let i = 0; i < ribs; i++) {
      const rib = group(p, 0, 0, 0, (tau * i) / ribs)
      tube(
        rib,
        sun,
        0.032,
        onion.map(([radius, height]) => [0, height, radius]),
        8,
      )
    }
  }
  gem(p, sun, 0, 1.37, 0, 0.125)
  cyl(p, '#e0730c', 0, 1.55, 0, 0.01, 0.058, 0.34, 6)
}

function oasis(g) {
  const sandstone = '#ffe3ad',
    terracotta = '#dc8551',
    tile = '#008a93'
  island(
    g,
    3.43,
    ['#bc6938', '#ffac4a', '#ffe09b'],
    [
      [0.14, 0.98],
      [0.31, 1],
      [0.51, 0.91],
    ],
  )
  box(g, sandstone, 0, 1.41, -0.95, 7.42, 2, 2.6)
  box(g, pearl, 0, 2.44, -0.95, 7.65, 0.2, 2.76)
  box(g, tile, 0, 2.61, -0.94, 7.45, 0.16, 2.64)
  cyl(g, pearl, 0, 3.26, -1, 1.71, 1.73, 1.53, 20)
  arcades(g, 0, 2.93, -1, 1.72, 0.89, 12, emerald, 0.46)
  cyl(g, sandstone, 0, 4.03, -1, 1.82, 1.87, 0.24, 20)
  cupola(g, 0, 4.13, -1, 1.97, 9)

  for (const s of sides) {
    const x = 3.39 * s
    const tower = group(g, x, 0.37, -1.1)
    cyl(tower, sandstone, 0, 1.72, 0, 0.48, 0.69, 3.55, 12)
    cyl(tower, gold, 0, 3.33, 0, 0.67, 0.49, 0.31, 12)
    cyl(tower, pearl, 0, 3.96, 0, 0.59, 0.62, 1.09, 12)
    arcades(tower, 0, 3.62, 0, 0.6, 0.78, 8, emerald, 0.3)
    cyl(tower, sandstone, 0, 4.55, 0, 0.77, 0.63, 0.23, 16)
    cupola(tower, 0, 4.62, 0, 0.72)
    box(g, sandstone, s * 2.15, 1.63, 0.22, 1.81, 2.27, 1.57)
    box(g, pearl, s * 2.15, 2.76, 0.22, 1.96, 0.16, 1.76)
    for (const dx of [-0.48, 0, 0.48]) {
      arch(g, tile, s * 2.15 + dx, 1.11, 1, 0.34, 1.22)
      arch(g, gold, s * 2.15 + dx, 1.21, 1.08, 0.16, 0.82)
    }
    disc(g, pearl, s * 2.12, 2.95, 0.25, 0.77, 0.77, 0.36, 12)
    cupola(g, s * 2.12, 3.12, 0.25, 0.83)
    palm(g, 3.62 * s, 0.44, 0.51, 1.21)
    palm(g, 2.39 * s, 0.47, 1.46, 0.8)
    blossoms(g, 3.12 * s, 0.56, 1.67, 0.45)
    blossoms(g, 1.52 * s, 0.58, 2.14, 0.36)
  }
  // Recessed turquoise portal with contrasting stepped gold filigree.
  box(g, pearl, 0, 2.17, 0.98, 3.13, 3.33, 1.29)
  box(g, gold, 0, 3.89, 0.98, 3.28, 0.18, 1.43)
  box(g, emerald, 0, 3.99, 1.09, 2.91, 0.06, 1.13)
  box(g, pearl, 0, 4.03, 1.09, 2.64, 0.04, 0.9)
  arch(g, pearl, 0, 3.86, 1.23, 1.52, 0.57, 0.46)
  arch(g, tile, 0, 3.87, 1.7, 1.21, 0.44, 0.07)
  gem(g, gold, 0, 4.04, 1.83, 0.15)
  for (const s of sides) {
    for (const dx of [0.85, 1.15]) {
      box(g, pearl, dx * s, 4.08, 1.58, 0.21, 0.22, 0.25)
      gem(g, gold, dx * s, 4.19, 1.58, 0.11)
    }
    cyl(g, gold, s * 1.14, 1.1, 2.02, 0.106, 0.16, 0.94, 6)
    gem(g, sun, s * 1.14, 1.59, 2.02, 0.19, 0.29, 0.19)
  }
  box(g, tile, 0, 2.23, 1.64, 2.74, 2.95, 0.08)
  arch(g, sun, 0, 0.85, 1.68, 2.49, 2.86, 0.11)
  arch(g, terracotta, 0, 0.85, 1.8, 2.15, 2.61)
  arch(g, '#781d36', 0, 0.85, 1.89, 1.8, 2.38)
  arch(g, honey, 0, 0.85, 1.98, 1.21, 1.89)
  box(g, terracotta, 0, 1.74, 2.07, 0.09, 1.76, 0.06)
  for (const s of sides) {
    cyl(g, pearl, s * 1.48, 2.2, 1.6, 0.14, 0.17, 3.46, 8)
    cupola(g, s * 1.48, 3.97, 1.6, 0.24)
  }
  steps(g, 0, 0.51, 2.51, 2.21, 0.47, 0.61, pearl, 4)
  pool(g, 0, 0.52, 2.7, 1.62, 0.63, pearl)
}

const charcoal = '#292435',
  basalt = '#473f51',
  magma = '#ff4206'
function lava(g, points, size) {
  tube(g, '#be1802', size * 1.23, points, 8)
  tube(
    g,
    magma,
    size,
    points.map(([x, y, z]) => [x + 0.07, y + size * 0.42, z + 0.07]),
    8,
  )
  tube(
    g,
    '#ffc319',
    size * 0.47,
    points.map(([x, y, z]) => [x + 0.12, y + size * 0.97, z + 0.13]),
    8,
  )
}

function cone(g) {
  const volcano = group(g, 0.91, 0, -1.19)
  const n = 30,
    points = []
  // A shared contour for the lava channels and the sharp rock spurs.
  function vertex(i, j, shift = 0) {
    const angle = (tau * i) / n
    const [radius, y] = [
      [3.1, 0.65],
      [2.69, 1.78],
      [2.23, 3.21],
      [1.52, 4.14],
      [1.04, 5.36],
      [0.79, 5.19],
    ][j]
    const r = radius * (1 + 0.051 * Math.cos((i * 7 * tau) / n) + 0.054 * Math.sin((i * 13 * tau) / n + j))
    return [
      Math.sin(angle) * r + 0.016 * j * j,
      y + 0.157 * Math.sin(angle * 11 + j),
      Math.cos(angle) * r * 0.64 + shift,
    ]
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 5; j++) {
      const a = vertex(i, j),
        b = vertex(i + 1, j),
        c = vertex(i + 1, j + 1),
        d = vertex(i, j + 1)
      points.push(...a, ...b, ...d, ...b, ...c, ...d)
    }
  }
  const land = new THREE.BufferGeometry()
  land.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  land.computeVertexNormals()
  object(volcano, '#38273b', land)
  disc(volcano, magma, 0.4, 5.19, 0, 0.93, 0.6, 0.21)
  disc(volcano, sun, 0.4, 5.29, 0, 0.69, 0.43, 0.16)
  for (const i of [26, 0, 4, 8, 13, 20]) {
    const curve = [4, 3, 2, 1, 0].map((j, k) => vertex(i + (k % 2 ? 0.6 : 0), j, 0.035))
    curve.unshift([0.45, 5.42, 0])
    lava(volcano, curve, i === 4 ? 0.205 : 0.137)
  }
  for (let i = 0; i < 7; i++) {
    const t = i * 2.4
    const h = 0.56 + 0.41 * Math.sin(i * 4)
    const plume = cyl(
      volcano,
      i % 2 ? magma : '#ffc21c',
      0.4 + Math.sin(t) * 0.49,
      5.42 + h / 3,
      0.34 * Math.cos(t),
      0.02,
      0.21,
      h,
      6,
    )
    plume.rotation.z = -0.41 * Math.sin(t)
    gem(volcano, '#ff8620', 0.5 + Math.sin(t) * 0.76, 6.04 + i * 0.14, 0.53 * Math.cos(t), 0.11)
  }
  for (let i = 0; i < 8; i++) {
    const p = 0.36 + i * 0.055
    gem(
      volcano,
      i < 2 ? '#ae4027' : '#685269',
      0.54 + 0.14 * i + 0.39 * Math.sin(3.7 * i),
      5.91 + i * 0.114,
      -0.014 * i,
      p,
      p * 0.78,
      p,
    )
  }
}

// Curved observation decks overlooking the lava falls.
function terrace(g, x, y, z, r, d) {
  disc(g, charcoal, x, y, z, r, d, 0.29)
  disc(g, '#ff7522', x, y + 0.18, z, r * 0.935, d * 0.935, 0.09)
  disc(g, '#ffbf52', x, y + 0.59, z, r * 0.89, d * 0.89, 0.84)
  for (let i = -5; i <= 5; i++) {
    const a = (tau * i) / 16
    box(g, '#5b2330', x + 0.89 * r * Math.sin(a), y + 0.61, z + 0.89 * d * Math.cos(a), 0.12, 0.96, 0.13)
  }
  disc(g, charcoal, x, y + 1.03, z, r * 0.95, d * 0.95, 0.24)
  disc(g, basalt, x, y + 1.18, z, r * 0.94, d * 0.94, 0.08)
}

function noctis(g) {
  island(
    g,
    5.2,
    ['#9e3513', '#ff8733', charcoal],
    [
      [0.15, 1],
      [0.31, 0.99],
      [0.72, 0.93],
    ],
  )
  for (let i = 0; i < 26; i++) {
    const a = (i * tau) / 26,
      h = 0.93 + 0.49 * Math.cos(i * 3)
    if (i === 0 || i === 25) continue
    const boulder = gem(
      g,
      i % 2 ? basalt : '#261d32',
      Math.sin(a) * 4.08,
      0.4 + h * 0.36,
      Math.cos(a) * 2.43,
      0.77,
      h * 0.64,
      0.68,
    )
    boulder.rotation.y = a + i
  }
  cone(g)
  terrace(g, -1.56, 1.19, 0.1, 2.41, 1.72)
  terrace(g, -1.48, 2.37, -0.24, 2.18, 1.52)
  terrace(g, -1.54, 3.54, -0.58, 1.74, 1.17)
  // Heliport on the penthouse terrace.
  disc(g, gold, -1.54, 4.77, -0.58, 1.17, 0.92, 0.041, 18)
  disc(g, charcoal, -1.54, 4.79, -0.58, 1.05, 0.81, 0.037, 18)
  for (const s of sides) box(g, pearl, -1.54 + s * 0.35, 4.83, -0.58, 0.19, 0.055, 0.93)
  box(g, pearl, -1.54, 4.83, -0.58, 0.74, 0.055, 0.19)
  terrace(g, 1.11, 1.48, 0.17, 1.41, 0.86)
  terrace(g, 0.62, 2.65, 0.23, 1.22, 0.92)
  // Rim of a sunken thermal bath.
  disc(g, magma, 0.62, 3.88, 0.23, 0.86, 0.65, 0.08, 16)
  disc(g, '#ffdc72', 0.62, 3.93, 0.23, 0.72, 0.51, 0.08, 16)
  disc(g, '#ef6734', 0.62, 3.98, 0.23, 0.56, 0.38, 0.06, 16)
  // Main lobby, dark basalt trimmed in gold.
  box(g, charcoal, -0.57, 2.12, 1.33, 1.35, 2.25, 1.14)
  arch(g, magma, -0.57, 1.18, 1.86, 1.13, 1.86, 0.08)
  arch(g, sun, -0.57, 1.18, 1.96, 0.9, 1.61, 0.08)
  box(g, '#772523', -0.57, 1.79, 2.06, 0.083, 1.23, 0.08)
  steps(g, -0.81, 0.72, 3.17, 1.54, 0.68, 1.18, '#f4b476', 6)
  disc(g, charcoal, 1.88, 1.31, 1.59, 1.78, 1.34, 0.79)
  pool(g, 1.88, 1.71, 1.59, 1.73, 1.19, '#ffe39c')
  lava(
    g,
    [
      [2.63, 3.45, -0.07],
      [3.29, 2.76, 0.18],
      [3.87, 1.81, 0.59],
      [4.13, 1.71, 1.04],
      [4.32, 0.34, 1.29],
    ],
    0.18,
  )
  for (const x of [1.27, 2.56]) {
    lava(
      g,
      [
        [x, 1.45, 2.41],
        [x, 1.31, 2.91],
        [x - 0.16, 0.52, 2.98],
        [x - 0.16, 0.14, 3.01],
      ],
      0.13,
    )
  }
  palm(g, -3.57, 1.06, 0.97, 1.24)
  palm(g, -2.89, 0.89, 1.66, 0.75)
  for (const [x, y, z] of [
    [-1.95, 1.27, 1.86],
    [-2.78, 2.46, 0.92],
    [-0.63, 3.64, 0.7],
    [0.63, 1.44, 2.36],
    [1.37, 2.69, 0.92],
  ]) {
    gem(g, '#2d762d', x, y, z, 0.5, 0.28, 0.36)
    for (let i = -1; i <= 1; i++) {
      gem(g, i ? '#f2321d' : '#ff7626', x + i * 0.13, y + 0.22, z + 0.2, 0.107, 0.29, 0.1).rotation.z =
        -i * 0.8
    }
  }
}

function fir(g, x, y, z, height) {
  const tree = group(g, x, y, z)
  tree.scale.setScalar(height)
  cyl(tree, '#523368', 0, 0.12, 0, 0.041, 0.067, 0.26, 5)
  for (let i = 0; i < 3; i++) {
    const radius = 0.285 - i * 0.048
    cyl(tree, '#07527e', 0, 0.37 + 0.19 * i, 0, 0, radius, 0.46, 8)
    cyl(tree, '#dff9ff', 0, 0.428 + 0.19 * i, 0, 0, radius * 0.94, 0.441, 8)
  }
}

function iceTower(g, x, y, z, r) {
  const p = group(g, x, y, z)
  p.scale.set(r, r * 0.99, r)
  cyl(p, '#98afff', 0, 1.33, 0, 0.83, 1, 2.72, 14)
  cyl(p, snow, 0, 2.41, 0, 1.07, 0.9, 0.24, 14)
  cyl(p, '#7f5bdc', 0, 3.06, 0, 0.97, 0.97, 1.08, 16)
  arcades(p, 0, 2.64, 0, 0.97, 0.78, 7, '#ffd267', 0.46)
  const windowCount = z < -1 ? 0 : 3
  for (let i = 0; i < windowCount; i++) {
    const face = group(p, 0, 0, 0, (i - 1) * 0.86)
    arch(face, indigo, 0, 1.01, 0.87, 0.59, 1.04, 0.12)
    arch(face, honey, 0, 1.04, 1, 0.39, 0.86, 0.035)
  }
  cyl(p, snow, 0, 3.62, 0, 1.25, 1.12, 0.25, 16)
  cyl(p, '#6843cf', 0, 4.54, 0, 0.06, 1.19, 1.71, 12)
  cyl(p, '#b092ff', 0, 4.03, 0, 0.89, 1.12, 0.22, 12)
  cyl(p, snow, 0, 4.95, 0, 0.035, 0.56, 0.83, 12)
  gem(p, gold, 0, 5.51, 0, 0.141, 0.229, 0.141)
}

// Pointed, faceted columns catch the light differently on each side.
function crystal(g, x, z, r, h) {
  const ice = group(g, x, 0, z, Math.PI / 6)
  const y = h - 2.05 * r
  cyl(ice, '#0887df', 0, (y + 0.6) / 2, 0, r, r * 0.94, y - 0.6, 6)
  cyl(ice, '#40eaff', 0, y + r, 0, 0.005, r, r * 2.01, 6)
  for (const s of sides) {
    tube(
      ice,
      '#b8fcff',
      0.058,
      [
        [s * 0.87 * r, y * 0.4, 0.5 * r],
        [s * 0.87 * r, y, 0.5 * r],
        [0, h, 0],
      ],
      5,
    )
  }
}

function aurora(g) {
  island(
    g,
    1.7,
    ['#3859bd', '#709ff4', snow],
    [
      [0.18, 1],
      [0.53, 0.96],
      [0.79, 0.88],
    ],
  )
  for (let i = 0; i < 19; i++) {
    const a = (i * tau) / 19,
      x = Math.sin(a) * 4,
      z = Math.cos(a) * 2.44
    if (!i || i >= 17 || (i >= 7 && i <= 12)) continue
    gem(g, i % 2 ? '#6986cc' : '#435b96', x, 0.54, z, 0.9, 0.57, 0.67)
    gem(g, snow, x, 0.81, z, 0.93, 0.45, 0.7)
  }
  box(g, '#b3b9ff', 0, 1.9, -0.62, 6.4, 2.66, 2.61)
  box(g, snow, 0, 3.19, -0.62, 6.71, 0.28, 2.91)
  crystal(g, 0, -1.18, 1.05, 8.3)
  for (const s of sides) {
    iceTower(g, 3.37 * s, 0.68, -0.82, 0.76)
    iceTower(g, 2.52 * s, 0.7, -1.53, 0.99)
    iceTower(g, 2.12 * s, 0.62, 0.77, 0.86)
    crystal(g, s * 1.18, -0.62, 0.62, 6.84)
    crystal(g, s * 0.71, 0.02, 0.56, 6.21)
    crystal(g, s * 1.33, 0.69, 0.46, 4.92)
    fir(g, s * 4.12, 0.69, 0.46, 2.41)
    fir(g, s * 3.45, 0.89, 1.46, 1.9)
    fir(g, s * 2.89, 1.02, 1.98, 1.25)
  }
  arch(g, snow, 0, 0.71, 0.01, 2.53, 5.9, 0.78)
  arch(g, '#2773ed', 0, 0.75, 0.81, 2.17, 5.21)
  arch(g, '#87ebff', 0, 0.76, 0.91, 1.84, 4.8)
  arch(g, sun, 0, 0.88, 1.04, 1.44, 3.99)
  box(g, snow, 0, 3.82, 1.16, 0.083, 1.79, 0.12)
  box(g, snow, 0, 3.96, 1.16, 1.19, 0.08, 0.12)
  for (const s of sides) {
    box(g, snow, 0, 3.96, 1.16, 0.081, 1.43, 0.12).rotation.z = s * 0.77
  }
  arch(g, snow, 0, 0.75, 1.03, 2.22, 2.79, 0.79)
  arch(g, indigo, 0, 0.87, 1.84, 1.86, 2.36)
  arch(g, '#ff9825', 0, 1, 1.94, 1.49, 1.97)
  arch(g, '#ffe269', 0, 1.04, 2.04, 1.06, 1.64)
  box(g, '#b24533', 0, 1.77, 2.13, 0.07, 1.29, 0.09)
  steps(g, 0.11, 0.67, 3.22, 1.98, 0.64, 1.27, '#e7ecff', 6)
  for (const s of sides) {
    cyl(g, '#4953be', s * 1.06, 1.2, 2.13, 0.084, 0.134, 0.91, 6)
    gem(g, gold, s * 1.06, 1.72, 2.13, 0.18, 0.31, 0.18)
  }
  // The frozen cascade spills over the front of the island.
  disc(g, '#57eaff', -1.94, 0.3, 2.46, 1, 0.65, 0.26, 14)
  for (let i = 0; i < 6; i++) {
    const x = -2.45 + 0.214 * i
    const z = 2.33 + i * 0.07
    const color = i % 2 ? '#33d8ff' : '#96fdff'
    tube(
      g,
      color,
      0.155,
      [
        [x, 1.04, 1.71],
        [x, 0.97, z - 0.31],
        [x, 0.4, z],
      ],
      6,
    )
  }
}

export function modelA(id) {
  const g = new THREE.Group()
  const build = [abyssara, oasis, noctis, aurora][id]
  build(g)
  return g
}
