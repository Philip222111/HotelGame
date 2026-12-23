// Model space is Y-up with the entrance facing +Z. Coordinates locate the centres of solids.
import {
  Group,
  Mesh,
  MeshStandardMaterial,
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const palette = new Map()
export function group(parent, x = 0, y = 0, z = 0, rotationY = 0) {
  const g = new Group()
  g.position.set(x, y, z)
  g.rotation.y = rotationY
  parent?.add(g)
  return g
}
function solid(parent, color, geo, x, y, z) {
  if (!palette.has(color)) palette.set(color, new MeshStandardMaterial({ color }))
  const m = new Mesh(geo, palette.get(color))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function box(p, c, x, y, z, w, h, d, bevel = 0) {
  return solid(p, c, bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new BoxGeometry(w, h, d), x, y, z)
}
export function cyl(p, c, x, y, z, t, b, h, steps = 24) {
  return solid(p, c, new CylinderGeometry(t, b, h, steps), x, y, z)
}
export function ball(p, c, x, y, z, rx, ry = rx, rz = rx) {
  const m = solid(p, c, new SphereGeometry(1, 10, 7), x, y, z)
  m.scale.set(rx, ry, rz)
  return m
}
export function ring(p, c, x, y, z, r, t) {
  const m = solid(p, c, new TorusGeometry(r, t, 7, 32), x, y, z)
  m.rotation.x = Math.PI / 2
  return m
}
export function palm(p, x, y, z, scale = 1) {
  const g = group(p, x, y, z, Math.sin(x + z) * 2)
  g.scale.setScalar(scale)
  cyl(g, 0x98502b, 0.13, 0.96, 0, 0.074, 0.13, 1.99, 7).rotation.z = -0.14
  for (let i = 0; i < 8; i++) {
    const leaf = group(g, 0.26, 1.93, 0, (i * Math.PI) / 4)
    const dark = i % 2 === 0
    const color = dark ? 0x168936 : 0x78c525
    const frond = ball(leaf, color, 0.34, dark ? 0.09 : 0.19, 0, 0.48, 0.11, 0.216)
    frond.rotation.z = dark ? 0.22 : 0.5
    const tip = cyl(leaf, color, 0.822, dark ? 0.035 : 0.19, 0, 0.18, 0.005, 0.72, 6)
    tip.rotation.z = dark ? 1.99 : 1.81
    tip.scale.set(0.41, 1, 1.07)
  }
  ball(g, 0x347d24, 0.25, 1.93, 0, 0.19)
  return g
}
export function bush(p, x, y, z, size = 1) {
  const g = group(p, x, y, z)
  g.scale.setScalar(size)
  ball(g, 0x247f31, 0, 0.36, 0, 0.56, 0.46, 0.52)
  ball(g, 0x6cba2d, -0.12, 0.56, 0.04, 0.46, 0.45, 0.42)
  ball(g, 0x92cd34, 0.32, 0.3, 0.2, 0.32)
  return g
}
