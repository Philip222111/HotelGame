import * as THREE from 'three'
import { group, box, cyl, ball, palm, bush } from './kit.js'

const tau = 2 * Math.PI
const white = '#fffdf2',
  foam = '#dbffff',
  brass = '#ffbb24'
const range = (n) => Array.from({ length: n }, (_, i) => i)

// A closed skin between horizontal outlines. Outlines run clockwise viewed from above.
function skin(parent, color, layers) {
  const v = [],
    slices = layers[0].length
  for (let i = 0; i < slices; i++) {
    const j = (i + 1) % slices
    for (let s = 1; s < layers.length; s++) {
      const a = layers[s - 1],
        b = layers[s]
      v.push(...a[i], ...b[i], ...b[j], ...a[i], ...b[j], ...a[j])
    }
    if (i > 0 && j > 0) {
      const a = layers[0],
        b = layers.at(-1)
      v.push(...a[0], ...a[i], ...a[j], ...b[0], ...b[j], ...b[i])
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color }))
  parent.add(mesh)
  return mesh
}

function terrain(parent, seed, levels) {
  const shape = range(24).map((i) => {
    const a = ((i + 0.2) * tau) / 24
    const r =
      1 + 0.038 * Math.sin(seed + 5 * a) + 0.045 * Math.cos(3 * a) + 0.024 * Math.cos(seed * 2 + 7 * a)
    return [r * Math.cos(a), r * Math.sin(a)]
  })
  let bottom
  for (const [color, y, w, d, z = 0] of levels) {
    const edge = shape.map(([x, t]) => [x * w, y, z + t * d])
    if (bottom) skin(parent, color, [bottom, edge])
    bottom = edge
  }
}

function rect(y, w, d) {
  return [
    [-w, y, -d],
    [w, y, -d],
    [w, y, d],
    [-w, y, d],
  ]
}

// A three-course thatched roof with scalloped edges and a darker underside.
function thatch(parent, y, scale) {
  const edge = (h, w, d, lip = 0) => {
    const corners = rect(y + h * scale, w * scale, d * scale)
    return range(32).map((i) => {
      const k = Math.floor(i / 8),
        t = (i % 8) / 8
      const [x, h, z] = corners[k].map((v, j) => v * (1 - t) + corners[(k + 1) % 4][j] * t)
      return [x, h - scale * (lip * (i % 2) + 0.085 * Math.sin(Math.PI * t)), z]
    })
  }
  skin(parent, '#733416', [edge(0, 1.92, 1.49, 0.09), edge(0.11, 2, 1.55, 0.09)])
  skin(parent, '#f6a138', [edge(0.11, 2, 1.55, 0.09), edge(0.62, 1.36, 1.05)])
  skin(parent, '#ffbd44', [edge(0.57, 1.47, 1.14, 0.055), edge(1.04, 0.86, 0.63)])
  skin(parent, '#ffe180', [edge(1.01, 0.96, 0.72, 0.045), edge(1.57, 0.37, 0.09)])
}

function villa(parent, x, z, s, angle, tower = false) {
  const p = group(parent, x, 0.71, z, angle)
  p.scale.setScalar(s)
  const teak = '#8a401d'
  box(p, teak, 0, 0, 0, 3.8, 0.22, 3.26)
  box(p, '#f1af59', 0, 0.12, 0, 3.84, 0.08, 3.3)
  box(p, '#fff7c5', 0, 1, 0, 2.96, 1.72, 2.13)
  box(p, '#0a536a', 0, 1, 0, 3.01, 1.4, 2.17)
  box(p, '#27c8db', 0, 1.42, 1.094, 2.94, 0.51, 0.02)
  for (const side of [-1, 1]) {
    for (const z of [-1.22, 1.3]) {
      box(p, teak, side * 1.62, 0.69, z, 0.18, 2.54, 0.18)
      box(p, '#f39237', side * 1.62, 1.57, z, 0.25, 0.24, 0.25)
    }
    box(p, teak, side * 0.57, 1, 1.13, 0.14, 1.68, 0.16)
    box(p, '#ffd99a', side * 1.19, 0.7, 1.5, 1.07, 0.105, 0.13)
    box(p, teak, side * 0.72, 0.42, 1.5, 0.12, 0.56, 0.12)
    box(p, '#ff6632', side * 1.3, 0.39, 1.3, 0.62, 0.42, 0.31, 0.06)
  }
  thatch(p, 1.97, 1)
  if (!tower) return
  box(p, '#00434d', 0, 3.32, 0, 1.28, 1.22, 1.11)
  for (const x of [-0.61, 0, 0.61]) box(p, '#ef8933', x, 3.46, 0.58, 0.12, 0.9, 0.13)
  thatch(p, 3.87, 0.58)
  cyl(p, teak, 0, 5.02, 0, 0.045, 0.085, 0.8, 8)
  box(p, '#ff4b29', 0.33, 5.24, 0, 0.62, 0.35, 0.055)
}

function kaiLoa(p) {
  terrain(p, 4, [
    [null, 0, 4.5, 3.1],
    ['#067eae', 0.17, 4.68, 3.17],
    ['#a5ffff', 0.24, 4.64, 3.09],
    ['#11deef', 0.33, 4.46, 2.97],
    ['#54fff2', 0.34, 4.26, 2.79],
    ['#fffdeb', 0.36, 4.23, 1.93, -0.95],
    ['#ffe898', 0.49, 4.12, 1.89, -0.95],
    ['#ffce65', 0.62, 3.86, 1.55, -0.94],
  ])
  villa(p, 0, -0.97, 1, 0.04, true)
  for (const s of [-1, 1]) {
    villa(p, 3.04 * s, 0.56, 0.61, -s * 0.33)
    palm(p, s * 2.72, 0.5, -1.35, 1.42)
    palm(p, s * 3.75, 0.5, -0.86, 1)
    bush(p, s * 2.06, 0.66, -0.14, 0.64)
    const pier = group(p, s * 1.57, 0.57, 1.5, s * 0.15)
    box(pier, '#a35322', 0, 0, 0, 2.27, 0.13, 0.65)
    for (let i = 0; i < 10; i++)
      box(pier, i % 3 ? '#ffd281' : '#f1ae53', i * 0.22 - 0.99, 0.09, 0, 0.2, 0.06, 0.67)
    for (const x of [-0.72, 0.72]) cyl(pier, '#723711', x, -0.01, 0.27, 0.071, 0.075, 0.66, 8)
  }
  box(p, '#974621', 0, 0.53, 1.73, 1.02, 0.21, 2.52)
  for (let i = 0; i < 11; i++)
    box(p, '#fbc06d', 0, 0.64 + Math.max(0, 3 - i) * 0.054, 0.58 + i * 0.23, 1.05, 0.065, 0.215)
  for (const x of [-0.48, 0.48])
    for (const z of [1, 2.04, 2.94]) {
      cyl(p, '#8a441d', x, 0.57, z, 0.069, 0.084, 0.82, 8)
      cyl(p, white, x, 0.985, z, 0.079, 0.079, 0.08, 8)
    }
  for (const [x, z] of [
    [1.37, 2.52],
    [-1.6, 2.19],
    [-1.34, 2.56],
    [1.92, 2.09],
  ]) {
    box(p, foam, x, 0.36, z, 0.42, 0.03, 0.065)
  }
}

function peak(p, x, z, w, d, h) {
  function layer(y, r, tilt) {
    return range(9).map((i) => {
      const a = (i * tau) / 9 + tilt
      const k = r * (1 + 0.085 * Math.cos(4 * a))
      return [x + w * k * Math.cos(a), y, z + d * k * Math.sin(a)]
    })
  }
  const low = layer(0.19, 1, 0),
    mid = layer(0.68 * h, 0.73, 0.2),
    top = layer(h, 0.58, 0.41)
  skin(p, '#59658a', [low, mid])
  skin(p, '#b9d5ee', [mid, top])
  skin(p, white, [top, layer(h + 0.09, 0.52, 0.44)])
}

function sailTower(p, x, z, w, h, angle) {
  const t = group(p, x, 0.87, z, angle)
  function cross(f, r = 1) {
    return range(16).map((i) => {
      const a = (i * tau) / 16
      const tilt = 0.18 * f ** 3
      return [
        w * (Math.cos(a) * r * (1 - 0.19 * f) + 0.13 * f),
        f * h + tilt * h * Math.cos(a),
        0.81 * w * Math.sin(a) * r,
      ]
    })
  }
  const shades = ['#0450a0', '#0666d1', '#008ce6', '#00bff2', '#008ade']
  for (let j = 0; j < 5; j++) {
    const f = j / 5
    skin(t, shades[j], [cross(f), cross(j === 4 ? 0.95 : f + 0.2)])
    skin(t, j % 2 ? foam : '#859eff', [cross(f, 1.047), cross(f + 0.03, 1.047)])
  }
  skin(t, white, [cross(0.938, 1.07), cross(1, 1.07)])
  // The inner pane follows the plane of the sloping white roof.
  const pane = cross(1, 0.84).map(([x, y, z]) => [x, h + (0.84 / 1.07) * (y - h) + 0.032, z])
  skin(t, '#06e5ff', [cross(0.94, 0.84), pane])
  for (const i of [0, 3, 6, 8, 12]) {
    const a = (i * tau) / 16
    const fin = group(t, w * Math.cos(a), 0, w * 0.81 * Math.sin(a), -a)
    const height = h * (1 + 0.18 * Math.cos(a))
    const dx = w * (0.13 - 0.19 * Math.cos(a))
    const beam = box(fin, i === 3 ? '#c4f3ff' : white, 0, height * 0.5, 0, 0.17 * w, height, 0.16 * w)
    beam.rotation.y = a
    beam.rotation.z = -Math.atan2(dx, height)
    beam.position.x += dx * 0.5 * Math.cos(a)
    beam.position.z -= dx * 0.5 * Math.sin(a)
  }
}

function skyvana(p) {
  terrain(p, 5, [
    [null, 0, 4.25, 2.79],
    ['#5d74bf', 0.25, 4.59, 3],
    ['#b7e6ff', 0.38, 4.52, 2.9],
    [white, 0.48, 4.41, 2.8],
    ['#bff4ff', 0.72, 4.16, 2.65],
  ])
  peak(p, -3.08, -0.78, 1.5, 1.7, 2.1)
  peak(p, 3.02, -0.48, 1.63, 1.78, 2.25)
  peak(p, 0, -1.03, 1.86, 1.7, 1.7)
  sailTower(p, 0, -1.04, 1.17, 6.28, 0.2)
  for (const s of [-1, 1]) {
    const high = s === 1 ? 4.05 : 4.44
    sailTower(p, s * 2.86, 0.02, 1, high, s * 0.43)
    const walk = group(p, s * 1.52, high - 0.65, -0.46, s * -0.36)
    box(walk, '#9c89ee', 0, -0.14, 0, 1.78, 0.28, 0.7)
    box(walk, white, 0, 0.04, 0, 1.78, 0.16, 0.85)
    box(walk, '#42f6ff', 0, 0.25, 0, 1.78, 0.29, 0.73)
    box(walk, white, 0, 0.42, 0, 1.79, 0.09, 0.81)
    for (const x of [-0.46, 0.46]) box(walk, white, x, 0.23, 0.37, 0.085, 0.37, 0.082)
    for (const i of [0, 1]) {
      const x = s * (3.4 + i * 0.65)
      ball(p, i ? foam : white, x, 1.33 - i * 0.28, 1.19 - i * 0.64, 0.71, 0.45, 0.69)
      ball(p, white, x + 0.45 * s, 1.15 - i * 0.22, 1.2 - i * 0.71, 0.44, 0.32, 0.46)
    }
  }
  // Panoramic three-storey reception and rooftop pool.
  const deck = group(p, 0, 0.65, 1.14)
  deck.scale.z = 0.61
  for (const k of [0, 1, 2]) {
    cyl(deck, white, 0, 0.17 + 0.48 * k, 0, 2.22 - k * 0.14, 2.1 - k * 0.14, 0.24)
    cyl(deck, '#007dc7', 0, 0.39 + 0.48 * k, 0, 1.96 - k * 0.14, 1.96 - k * 0.14, 0.24)
  }
  cyl(deck, white, 0, 1.61, 0, 1.87, 1.79, 0.22)
  cyl(deck, '#795afe', 0, 1.67, 0, 1.9, 1.89, 0.086)
  cyl(deck, '#02eafa', 0, 1.73, 0, 1.49, 1.49, 0.05)
  for (const x of [-1, 1]) box(deck, foam, x * 0.6, 1.77, 0.36, 0.6, 0.03, 0.11)
}

function xanthara(p) {
  terrain(p, 6, [
    [null, 0, 4.45, 3.06],
    ['#216c43', 0.29, 4.61, 3.18],
    ['#3ce6ec', 0.38, 4.56, 3.11],
    ['#23bfd9', 0.42, 4.33, 3.04],
    ['#8b6141', 0.89, 4.18, 2.63, -0.26],
    ['#70af16', 1.04, 4.12, 2.53, -0.27],
  ])
  const stone = '#e9aa49',
    shade = '#935520',
    jungle = '#066544',
    jade = '#05bec0'
  const t = group(p, 0, 1.04, -0.38)
  for (let k = 0; k < 5; k++) {
    const w = 3.06 - k * 0.466,
      d = 2.18 - k * 0.334,
      y = k * 0.63
    skin(t, k % 2 ? '#d58530' : '#c17a30', [rect(y, w, d), rect(y + 0.58, w - 0.18, d - 0.12)])
    box(t, shade, 0, y + 0.47, 0, 2 * w, 0.148, 2 * d)
    box(t, '#ffd774', 0, y + 0.59, 0, 2 * w + 0.03, 0.135, 2 * d + 0.045)
    for (const s of [-1, 1]) {
      box(t, jungle, s * (w - 0.32), y + 0.26, d - 0.03, 0.31, 0.32, 0.13)
      box(t, brass, s * (w - 0.32), y + 0.26, d + 0.044, 0.15, 0.17, 0.035)
      if (k < 4) {
        box(t, shade, s * w, y + 0.22, 0, 0.09, 0.31, 1.43)
        for (const z of [-0.44, 0, 0.44]) box(t, jade, s * (w + 0.06), y + 0.23, z, 0.054, 0.18, 0.23)
      }
    }
  }
  // A single processional staircase leads to the chamber at the summit.
  for (let k = 0; k < 18; k++) {
    const h = k * 0.2
    box(t, k % 2 ? '#f7b954' : '#d99233', 0, h - 0.4, 3.04 - k * 0.136, 1.07, 0.53, 0.21)
  }
  for (const s of [-1, 1]) {
    box(t, '#ffe186', s * 0.57, 1.47, 1.91, 0.18, 0.27, 4.24).rotation.x = 0.965
    box(t, '#885020', s * 0.61, 0.11, 2.73, 0.44, 0.97, 0.52)
    box(t, '#ffd44d', s * 0.61, 0.67, 2.73, 0.55, 0.29, 0.62)
  }
  box(t, jungle, 0, 3.77, 0, 1.81, 1.37, 1.46)
  box(t, '#341f23', 0, 3.73, 0.735, 0.75, 1.23, 0.08)
  for (const s of [-1, 1]) {
    box(t, stone, s * 0.66, 3.82, 0.69, 0.41, 1.3, 0.38)
    for (const y of [3.38, 4.23]) box(t, brass, s * 0.66, y, 0.69, 0.53, 0.14, 0.5)
    for (const z of [-0.42, 0, 0.42]) box(t, stone, s * 0.93, 3.85, z, 0.18, 1.17, 0.22)
    box(t, jade, s * 0.66, 3.85, 0.915, 0.21, 0.33, 0.091)
  }
  box(t, brass, 0, 4.52, 0, 2.29, 0.29, 1.86)
  box(t, '#f09b16', 0, 4.78, 0, 1.76, 0.25, 1.39)
  const sun = group(t, 0, 4.92, 0.39)
  sun.rotation.x = -0.43
  cyl(sun, '#fff082', 0, 0, 0, 0.62, 0.62, 0.22, 12).rotation.x = Math.PI / 2
  cyl(sun, '#e26e00', 0, 0, 0.14, 0.46, 0.46, 0.13, 12).rotation.x = Math.PI / 2
  cyl(sun, jade, 0, 0, 0.22, 0.27, 0.27, 0.105, 6).rotation.x = Math.PI / 2
  for (const a of range(9).map((i) => (i - 4) * 0.415)) {
    box(sun, '#ffaa00', Math.sin(a) * 0.74, Math.cos(a) * 0.74, 0, 0.19, 0.37, 0.18).rotation.z = -a
  }
  for (const s of [-1, 1]) {
    palm(p, 3.17 * s, 0.96, -1.52, 1.25)
    for (const k of [0, 1, 2]) {
      const w = 2.95 - k * 0.466,
        d = 1.86 - k * 0.334
      ball(t, '#188835', s * w, 0.62 + k * 0.63, d - 0.69, 0.22, 0.16, 0.61)
      ball(t, '#8ac625', s * (w - 0.17), 0.69 + k * 0.63, d - 0.27, 0.39, 0.17, 0.29)
    }
    for (const [x, z, l] of [
      [2.7, -0.5, 1.43],
      [3.74, -0.43, 1.03],
      [2.03, 1.49, 0.91],
      [1.54, 2.17, 0.54],
    ]) {
      bush(p, x * s, 0.96, z, l)
      ball(p, '#fc492e', x * s - 0.18, 0.96 + l * 0.72, z + l * 0.37, 0.16)
    }
  }
  // Split cascades flow from the second terrace to turquoise pools.
  for (const s of [-1, 1]) {
    const fall = group(p, 3 * s, 0, 0.89, s * 0.4)
    box(fall, '#795e3b', 0, 1.57, -0.21, 1.04, 1.23, 0.83)
    ball(fall, '#72ab26', 0, 2.18, -0.22, 0.63, 0.22, 0.44)
    box(fall, '#2de7f5', 0, 2.23, 0.1, 0.84, 0.12, 0.37)
    box(fall, '#0aa5e1', 0, 1.4, 0.38, 0.85, 1.78, 0.37).rotation.x = -0.24
    box(fall, '#59f4fd', -0.19, 1.42, 0.54, 0.29, 1.78, 0.17).rotation.x = -0.24
    box(fall, foam, 0.26, 1.67, 0.5, 0.086, 1.32, 0.105).rotation.x = -0.24
    ball(fall, '#1bdfee', 0, 0.59, 0.91, 0.95, 0.26, 0.62)
    for (const x of [-0.36, 0.01, 0.34]) ball(fall, foam, x, 0.81, 0.71, 0.27, 0.19, 0.29)
  }
}

function orbit(parent, color, r, w, h) {
  // The inner wall and rim are solid too, so the bands work from either side.
  const N = 56,
    v = []
  const edge = (i) => {
    const a = (i * tau) / N
    return [
      [r - w, -h],
      [r - w, h],
      [r + w, h],
      [r + w, -h],
    ].map(([d, y]) => [Math.cos(a) * d, y, Math.sin(a) * d])
  }
  for (let i = 0; i < N; i++) {
    const a = edge(i),
      b = edge(i + 1)
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4
      v.push(...a[k], ...b[k], ...b[j], ...a[k], ...b[j], ...a[j])
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  geometry.computeVertexNormals()
  parent.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color })))
}

function lunara(p) {
  const violet = '#6524d2',
    ink = '#211854',
    pink = '#ff2cba',
    silver = '#dbdbff',
    lilac = '#cd7afb'
  terrain(p, 7, [
    [null, 0, 4.17, 2.91],
    [ink, 0.32, 4.59, 3.08],
    [pink, 0.44, 4.64, 3.12],
    ['#5139bf', 0.65, 4.52, 3],
    ['#a27dff', 0.73, 4.33, 2.92],
  ])
  // Crystalline rock outcrops surround the station.
  for (const s of [-1, 1]) {
    for (const [x, z, h] of [
      [3.85, -0.61, 1.28],
      [3.85, 0.83, 0.64],
      [3.28, 1.46, 1.1],
      [2.87, 1.86, 0.62],
      [1.66, 2.29, 0.4],
    ]) {
      const crystal = group(p, s * x, 0.49, z)
      crystal.rotation.z = -s * 0.31
      cyl(crystal, violet, 0, 0.37 * h, 0, 0.29, 0.4, 0.75 * h, 5)
      cyl(crystal, z > 1.5 ? foam : pink, 0, 0.96 * h, 0, 0.01, 0.29, 0.44 * h, 5)
    }
  }
  function station(x, z, r, y) {
    const g = group(p, x, 0.69, z)
    g.scale.set(r, y, r)
    for (let i = 0; i < 2; i++) {
      cyl(g, ink, 0, 0.24 + i * 0.48, 0, 0.89, 0.8, 0.48)
      cyl(g, silver, 0, 0.44 + i * 0.48, 0, 1, 0.89, 0.185)
      cyl(g, pink, 0, 0.32 + i * 0.48, 0, 0.95, 0.92, 0.076)
      for (let k = -3; k <= 3; k++) {
        const a = k * 0.42
        box(
          g,
          k % 2 ? lilac : '#86ffff',
          0.86 * Math.sin(a),
          0.18 + i * 0.48,
          0.86 * Math.cos(a),
          0.2,
          0.14,
          0.067,
        ).rotation.y = a
      }
    }
    cyl(g, '#6039d6', 0, 1.04, 0, 0.82, 0.91, 0.099)
  }
  station(0, -0.28, 2.4, 2.58)
  for (const s of [-1, 1]) {
    station(2.72 * s, 0.12, 1.04, 1.36)
    ball(p, '#ffc6fd', 2.72 * s, 2.11, 0.12, 0.72, 0.52, 0.72)
  }
  station(0, 1.51, 1.37, 1.05)
  cyl(p, '#57fff0', 0, 1.86, 1.51, 0.95, 0.95, 0.12)
  cyl(p, '#1192ef', 0, 1.92, 1.51, 0.76, 0.76, 0.055)
  // The planetarium uses a banded sphere surrounded by tilted orbital walkways.
  const planet = group(p, 0, 4.99, -0.35)
  planet.rotation.z = 0.44
  planet.rotation.x = -0.21
  const colors = [
    '#4329a6',
    '#8423de',
    '#ba32ff',
    '#ff5adf',
    '#f796ff',
    '#b64fff',
    '#862bff',
    '#b450ff',
    '#d28eff',
    '#dbadff',
    '#fff0ff',
  ]
  const section = (k) => {
    const a = Math.PI * (k / colors.length - 0.5)
    const r = 2.15 * Math.cos(a)
    return range(32).map((i) => [
      r * Math.cos((i * tau) / 32),
      2.15 * Math.sin(a),
      r * Math.sin((i * tau) / 32),
    ])
  }
  for (let i = 0; i < colors.length; i++) skin(planet, colors[i], [section(i), section(i + 1)])
  planet.scale.z = 0.89
  orbit(planet, '#fff286', 2.57, 0.075, 0.064)
  orbit(planet, '#ff87ca', 3.03, 0.25, 0.083)
  orbit(planet, '#f827ad', 3.35, 0.071, 0.085)
  orbit(planet, '#d7edff', 3.67, 0.083, 0.052)
  ball(planet, '#e5ffff', -3.62, 0.05, 0.45, 0.29)
  ball(planet, '#ffeb49', 2.74, 0.05, 2.44, 0.22)
}

export function modelB(id) {
  const root = new THREE.Group()
  const build = [kaiLoa, skyvana, xanthara, lunara][id - 4]
  build(root)
  return root
}
