import {
  Mesh,
  MeshStandardMaterial,
  WebGLRenderer,
  Scene,
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  ShadowMaterial,
  PlaneGeometry,
  DoubleSide,
  PCFSoftShadowMap,
  BufferGeometry,
  Float32BufferAttribute,
} from 'three'
import { sites, width, height } from './layout.js'
import { modelA } from './hotels-a.js'
import { modelB } from './hotels-b.js'

// Bake the miniature parts into one mesh per resort. This keeps rendering a
// complete island affordable on phones without sacrificing architectural detail.
const library = []
const ceramic = new MeshStandardMaterial({ vertexColors: true, roughness: 0.63, side: DoubleSide })
function miniature(id) {
  if (!library[id]) {
    const root = id < 4 ? modelA(id) : modelB(id)
    root.updateMatrixWorld(true)
    const pos = [],
      norm = [],
      rgb = []
    root.traverse((part) => {
      if (!part.isMesh) return
      const geom = part.geometry.clone().applyMatrix4(part.matrixWorld)
      if (!geom.attributes.normal) geom.computeVertexNormals()
      const color = part.material.color
      const { position, normal } = geom.attributes
      for (let j = 0; j < (geom.index?.count ?? position.count); j++) {
        const i = geom.index?.getX(j) ?? j
        pos.push(position.getX(i), position.getY(i), position.getZ(i))
        norm.push(normal.getX(i), normal.getY(i), normal.getZ(i))
        rgb.push(color.r, color.g, color.b)
      }
      geom.dispose()
    })
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new Float32BufferAttribute(norm, 3))
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
    g.computeBoundingBox()
    library[id] = g
  }
  const m = new Mesh(library[id], ceramic)
  m.castShadow = m.receiveShadow = true
  return m
}

function studio(w, h, size) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.setSize(w * size, h * size, false)
  const scene = new Scene()
  const camera = new OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.05, w * 4)
  const key = new DirectionalLight(0xfff4dc, 2.35)
  key.position.set(-0.65 * w, 1.2 * w, 0.55 * w)
  key.castShadow = true
  const span = w * 0.8
  key.shadow.mapSize.setScalar(w > 100 ? 2048 : 512)
  Object.assign(key.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 0.1,
    far: 3 * w,
  })
  key.shadow.normalBias = w * 0.00085
  key.shadow.bias = -0.00019
  const rim = new DirectionalLight(0xc8f4ff, 0.88)
  rim.position.set(2, 3, -4)
  const floor = new Mesh(
    new PlaneGeometry(3 * w, 3 * w),
    new ShadowMaterial({ opacity: 0.39, color: 0x102136 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -w * 0.0005
  floor.receiveShadow = true
  scene.add(key, rim, new HemisphereLight(0xfff7ff, 0xbabdd9, 1.4), floor)
  function render(angle, center = 0) {
    camera.position.set(0, center + w * 1.8 * Math.sin(angle), w * 1.8 * Math.cos(angle))
    camera.lookAt(0, center, 0)
    renderer.render(scene, camera)
  }
  return { canvas, scene, render, camera }
}

let board, viewer
function fallback(el) {
  el.innerHTML = sites
    .map(
      ([x, y], i) => `<img class="flat" alt="" src="${art[i]}" style="left:${x / 12}%;top:${(y - 30) / 9}%">`,
    )
    .join('')
}
export function setupResorts(el) {
  try {
    board = studio(width, height, window.innerWidth < 650 ? 1.25 : 1.75)
    if (!board) return fallback(el)
    const angle = 0.73
    sites.forEach(([x, y, scale, turn], i) => {
      const m = miniature(i)
      m.position.set(x - width / 2, 0, (y - height / 2) / Math.sin(angle))
      m.rotation.y = turn
      m.scale.setScalar(scale)
      board.scene.add(m)
    })
    el.append(board.canvas)
    board.render(angle)
    board.canvas.addEventListener('webglcontextlost', () => fallback(el))
    board.canvas.addEventListener('webglcontextrestored', () => {
      el.replaceChildren(board.canvas)
      board.render(angle)
    })
  } catch (err) {
    console.warn('3D-Ansicht nicht verfügbar', err)
    fallback(el)
  }
}

// The inspection scene is reused, not recreated every time a deed opens.
// Only render on changes. The board remains mounted underneath the dialog.
export function inspect(id, container) {
  if (!board) return
  try {
    viewer ??= studio(16, 10, 58)
    if (!viewer) return
    const { scene, canvas, render, camera } = viewer
    if (viewer.model) scene.remove(viewer.model)
    const m = (viewer.model = miniature(id))
    scene.add(m)
    container.innerHTML =
      '<div class="controls3d"><span>Zum Drehen ziehen</span><button type="button" aria-label="Links drehen">↶</button><button type="button" aria-label="Rechts drehen">↷</button></div>'
    container.prepend(canvas)
    container.classList.add('live')
    let tilt = 0.51
    m.rotation.y = sites[id][3]
    // Reframe the projected silhouette as the user tilts the miniature. This
    // leaves space above the tallest spire and below the nearest terrace.
    const draw = () => {
      const coords = m.geometry.attributes.position.array
      const sinX = Math.sin(tilt),
        cosX = Math.cos(tilt)
      const sinY = Math.sin(m.rotation.y),
        cosY = Math.cos(m.rotation.y)
      let low = Infinity,
        high = -Infinity
      for (let i = 0; i < coords.length; i += 3) {
        const y = coords[i + 1] * cosX - (coords[i + 2] * cosY - coords[i] * sinY) * sinX
        low = Math.min(low, y)
        high = Math.max(high, y)
      }
      camera.zoom = Math.min(1.15, 8.9 / (high - low))
      camera.updateProjectionMatrix()
      render(tilt, ((low + high) * 0.5) / cosX)
    }
    const rotate = (x, y = 0) => {
      m.rotation.y += x
      tilt = Math.max(0.15, Math.min(1.3, tilt + y))
      draw()
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      let x = e.clientX,
        y = e.clientY
      canvas.onpointermove = (evt) => {
        if (!canvas.hasPointerCapture(evt.pointerId)) return
        rotate((evt.clientX - x) * 0.014, (evt.clientY - y) * 0.008)
        x = evt.clientX
        y = evt.clientY
      }
    }
    canvas.onlostpointercapture = () => (canvas.onpointermove = null)
    const [left, right] = container.querySelectorAll('button')
    left.onclick = () => rotate(-0.55)
    right.onclick = () => rotate(0.55)
    draw()
  } catch (err) {
    console.warn('Modellansicht nicht verfügbar', err)
  }
}
