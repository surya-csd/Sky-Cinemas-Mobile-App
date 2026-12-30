// Vanilla three.js port of the website's features/booking/three/* (Room, SeatInstances, CameraRig, layout, theme).
// Runs inside a WebView. RN -> page: window.__seat3d(msg). Page -> RN: ReactNativeWebView.postMessage(JSON).
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const post = (m) => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(m))

// ---------- theme / layout (verbatim from the website) ----------
const SKY = { interactive: '#2878C7' }
const SEAT_COLORS = { available: '#35d0e0', selected: '#3fe0a8', booked: '#3B414C', vip: '#9d72f2', family: '#ffdb6b', unavailable: '#7B8494' }
const CATEGORY_LABEL = { standard: 'General seat', vip: 'VIP recliner', family: 'Family seat' }
const AUDITORIUM = {
  hall: { halfWidth: 11, frontZ: -1.4, backZ: 21.5, height: 12 },
  screen: { width: 14, height: 5.86, bottom: 1.7, z: 0, curveRadius: 30 },
  rows: { firstZ: 7.4, pitch: 1.15, rise: 0.3, curve: 0.009 },
  seat: { pitch: 0.66, aisleGap: 1.2, eyeHeight: 1.12, eyeSetback: 0.12, focusZ: -14 },
}
const screenCentreY = () => AUDITORIUM.screen.bottom + AUDITORIUM.screen.height / 2

function layoutSeats(rawSeats) {
  const { rows, seat } = AUDITORIUM
  const wide = rawSeats.length > 0 && rawSeats.every((s) => s.category === 'vip')
  const pitchX = seat.pitch * (wide ? 1.3 : 1)
  const pitchZ = rows.pitch * (wide ? 1.3 : 1)
  const rowLetters = [...new Set(rawSeats.map((s) => s.row))]
  const rowCounts = {}
  const slot = (s) => (s.col != null ? s.col + 1 : s.number)
  for (const s of rawSeats) rowCounts[s.row] = Math.max(rowCounts[s.row] ?? 0, slot(s))
  const rowsMeta = rowLetters.map((row, index) => ({ row, index, count: rowCounts[row], z: rows.firstZ + index * pitchZ, y: index * rows.rise }))
  const seats = rawSeats.map((s, index) => {
    const rowIndex = rowLetters.indexOf(s.row)
    const gridded = s.col != null
    const n = gridded ? s.cols : rowCounts[s.row]
    const colIndex = slot(s) - 1
    const split = Math.floor(n / 2)
    const x = gridded ? (colIndex - (n - 1) / 2) * pitchX : (colIndex - (n - 1) / 2) * pitchX + (colIndex >= split ? seat.aisleGap / 2 : -seat.aisleGap / 2)
    const z = rowsMeta[rowIndex].z + rows.curve * x * x
    const y = rowsMeta[rowIndex].y
    const yaw = Math.atan2(x, z - seat.focusZ)
    return { ...s, index, rowIndex, colIndex, x, y, z, yaw }
  })
  return { seats, rowsMeta }
}
const getEyePosition = (s) => ({ x: s.x + Math.sin(s.yaw) * AUDITORIUM.seat.eyeSetback, y: s.y + AUDITORIUM.seat.eyeHeight, z: s.z + Math.cos(s.yaw) * AUDITORIUM.seat.eyeSetback })

// ---------- renderer ----------
const canvas = document.getElementById('c')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.15
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); post({ type: 'error', message: 'WebGL context lost' }) })
const scene = new THREE.Scene()
scene.background = new THREE.Color('#081426')
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120)

// ---------- lights ----------
scene.add(new THREE.AmbientLight('#7f9fcf', 0.55))
scene.add(new THREE.HemisphereLight('#6f9ad6', '#0a1730', 0.65))
{
  const { screen } = AUDITORIUM
  const p = new THREE.PointLight('#8fbaf5', 90, 40, 1.6)
  p.position.set(0, screen.bottom + screen.height / 2, 3.5)
  scene.add(p)
  const d = new THREE.DirectionalLight('#cfe0ff', 1.1)
  d.position.set(3, 14, 12)
  d.castShadow = true
  d.shadow.mapSize.set(1024, 1024)
  Object.assign(d.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 })
  d.shadow.bias = -0.0004
  scene.add(d)
}

// ---------- room ----------
function screenTexture() {
  const w = 2048, h = Math.round(w / (AUDITORIUM.screen.width / AUDITORIUM.screen.height))
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d')
  const bg = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.05, w / 2, h / 2, w * 0.6)
  bg.addColorStop(0, '#2c6fb3'); bg.addColorStop(0.45, '#15365F'); bg.addColorStop(1, '#081426')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h)
  const glow = ctx.createLinearGradient(0, h * 0.62, 0, h)
  glow.addColorStop(0, 'rgba(214,184,117,0)'); glow.addColorStop(1, 'rgba(214,184,117,0.22)')
  ctx.fillStyle = glow; ctx.fillRect(0, h * 0.62, w, h * 0.38)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#F4E6BF'; ctx.font = `600 ${Math.round(h * 0.2)}px Georgia, serif`
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(h * 0.03)}px`
  ctx.fillText('SKY CINEMAS', w / 2, h * 0.46)
  ctx.fillStyle = '#A9C9E8'; ctx.font = `500 ${Math.round(h * 0.052)}px Arial, sans-serif`
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(h * 0.02)}px`
  ctx.fillText('PREMIUM LARGE FORMAT', w / 2, h * 0.64)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}
function labelTexture(text) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#A9C9E8'; ctx.font = '600 84px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText(text, 64, 70)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

let roomGroup = null
function buildRoom(rowsMeta, seats) {
  if (roomGroup) { scene.remove(roomGroup); roomGroup.traverse((o) => { o.geometry && o.geometry.dispose(); if (o.material) { (o.material.map) && o.material.map.dispose(); o.material.dispose && o.material.dispose() } }) }
  const g = (roomGroup = new THREE.Group())
  const { hall, rows, screen } = AUDITORIUM
  // screen
  {
    const geo = new THREE.PlaneGeometry(screen.width, screen.height, 64, 1)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, screen.curveRadius - Math.sqrt(screen.curveRadius ** 2 - x * x)) }
    geo.computeVertexNormals()
    const grp = new THREE.Group(); grp.position.set(0, screen.bottom + screen.height / 2, 0)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(screen.width + 1.1, screen.height + 0.9, 0.2), new THREE.MeshStandardMaterial({ color: '#02060d', roughness: 0.9 }))
    frame.position.z = -0.18
    grp.add(frame, new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: screenTexture(), toneMapped: false })))
    g.add(grp)
  }
  // platforms
  {
    const width = hall.halfWidth * 2 - 0.02
    const last = rowsMeta[rowsMeta.length - 1]
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, rowsMeta[0].z - rows.pitch / 2 - hall.frontZ), new THREE.MeshStandardMaterial({ color: '#0c1c36', roughness: 0.9 }))
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (hall.frontZ + rowsMeta[0].z - rows.pitch / 2) / 2); floor.receiveShadow = true
    g.add(floor)
    for (const r of rowsMeta) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(width, r.y + 0.2, rows.pitch), new THREE.MeshStandardMaterial({ color: r.index % 2 ? '#0e2140' : '#0f2444', roughness: 0.92 }))
      m.position.set(0, r.y - (r.y + 0.2) / 2, r.z); m.receiveShadow = true
      g.add(m)
    }
    const backDepth = hall.backZ - (last.z + rows.pitch / 2)
    const walk = new THREE.Mesh(new THREE.BoxGeometry(width, last.y + 0.2, backDepth), new THREE.MeshStandardMaterial({ color: '#0c1c36', roughness: 0.92 }))
    walk.position.set(0, last.y - (last.y + 0.2) / 2, last.z + rows.pitch / 2 + backDepth / 2); walk.receiveShadow = true
    g.add(walk)
    const strip = new THREE.InstancedMesh(new THREE.BoxGeometry(width - 0.6, 0.04, 0.03), new THREE.MeshBasicMaterial({ color: '#3f94e6', toneMapped: false }), rowsMeta.length)
    const d = new THREE.Object3D()
    rowsMeta.forEach((r, i) => { d.position.set(0, r.y - 0.03, r.z - rows.pitch / 2 + 0.02); d.updateMatrix(); strip.setMatrixAt(i, d.matrix) })
    g.add(strip)
  }
  // walls
  {
    const depth = hall.backZ - hall.frontZ
    const shell = new THREE.Mesh(new THREE.BoxGeometry(hall.halfWidth * 2, hall.height, depth), [
      ['#0c1f3c', 0.95], ['#0c1f3c', 0.95], ['#0a1830', 1], ['#0a1830', 1], ['#0d2140', 0.95], ['#050c18', 0.95],
    ].map(([color, roughness]) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.BackSide })))
    shell.position.set(0, hall.height / 2, (hall.frontZ + hall.backZ) / 2); shell.receiveShadow = true
    g.add(shell)
    const count = Math.floor((depth - 3) / 0.95)
    const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 7.2, 0.5), new THREE.MeshStandardMaterial({ color: '#13294d', roughness: 0.8, metalness: 0.05 }), count * 2)
    const d = new THREE.Object3D(); let i = 0
    for (const side of [-1, 1]) for (let k = 0; k < count; k++) { d.position.set(side * (hall.halfWidth - 0.08), 4.3, hall.frontZ + 1.6 + k * 0.95); d.updateMatrix(); slats.setMatrixAt(i++, d.matrix) }
    g.add(slats)
    for (const s of [-1, 1]) for (const y of [0.5, 8.4]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, depth - 0.2), new THREE.MeshBasicMaterial({ color: SKY.interactive, toneMapped: false }))
      led.position.set(s * (hall.halfWidth - 0.04), y, (hall.frontZ + hall.backZ) / 2); g.add(led)
    }
    const baffles = new THREE.InstancedMesh(new THREE.BoxGeometry(hall.halfWidth * 2 - 0.4, 0.5, 0.35), new THREE.MeshStandardMaterial({ color: '#0b1a31', roughness: 0.9 }), 8)
    for (let k = 0; k < 8; k++) { d.position.set(0, hall.height - 0.35, hall.frontZ + 2 + k * 2.6); d.updateMatrix(); baffles.setMatrixAt(k, d.matrix) }
    g.add(baffles)
  }
  // row labels
  {
    const tex = Object.fromEntries(rowsMeta.map((r) => [r.row, labelTexture(r.row)]))
    const ends = {}
    for (const s of seats) { const e = (ends[s.row] ??= { min: s, max: s }); if (s.x < e.min.x) e.min = s; if (s.x > e.max.x) e.max = s }
    for (const r of rowsMeta) [ends[r.row].min, ends[r.row].max].forEach((s, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[r.row], transparent: true, depthWrite: false }))
      sp.position.set(s.x + (i ? 0.75 : -0.75), r.y + 0.5, s.z); sp.scale.set(0.55, 0.55, 1); g.add(sp)
    })
  }
  scene.add(g)
}

// ---------- seats ----------
const PARTS = {
  cushion: { pos: [0, 0.43, -0.02], rot: [0, 0, 0] }, back: { pos: [0, 0.86, 0.26], rot: [0.2, 0, 0] }, pillow: { pos: [0, 1.0, 0.16], rot: [0.2, 0, 0] },
  base: { pos: [0, 0.18, 0.06], rot: [0, 0, 0] }, foot: { pos: [0, 0.3, -0.5], rot: [-0.5, 0, 0] },
  armL: { pos: [-0.31, 0.55, -0.02], rot: [0, 0, 0] }, armR: { pos: [0.31, 0.55, -0.02], rot: [0, 0, 0] },
  woodL: { pos: [-0.31, 0.715, -0.02], rot: [0, 0, 0] }, woodR: { pos: [0.31, 0.715, -0.02], rot: [0, 0, 0] },
  lampL: { pos: [-0.31, 0.77, -0.24], rot: [0, 0, 0] }, lampR: { pos: [0.31, 0.77, -0.24], rot: [0, 0, 0] },
}
const HOVER_LIFT = 0.07, SELECTED_LIFT = 0.03
const DARK = new THREE.Color('#141c2b'), WOOD = new THREE.Color('#8c5b36'), LAMP = new THREE.Color('#ffd9a0')
const bodyColor = (s) => (s.status === 'booked' ? '#23242c' : s.status === 'unavailable' ? '#33353d' : s.category === 'vip' ? '#7a5240' : s.category === 'family' ? '#6b5a2a' : '#35496e')
const statusColor = (s) => (s.status === 'booked' ? SEAT_COLORS.booked : s.status === 'unavailable' ? SEAT_COLORS.unavailable : s.category === 'vip' ? SEAT_COLORS.vip : s.category === 'family' ? SEAT_COLORS.family : SEAT_COLORS.available)

const geo = {
  cushion: new RoundedBoxGeometry(0.56, 0.15, 0.56, 3, 0.05), back: new RoundedBoxGeometry(0.58, 0.68, 0.16, 3, 0.06), pillow: new RoundedBoxGeometry(0.38, 0.26, 0.1, 3, 0.05),
  foot: new RoundedBoxGeometry(0.5, 0.1, 0.44, 3, 0.04), base: new THREE.BoxGeometry(0.14, 0.36, 0.34), arm: new RoundedBoxGeometry(0.1, 0.3, 0.62, 2, 0.035),
  wood: new THREE.BoxGeometry(0.08, 0.03, 0.5), lamp: new THREE.BoxGeometry(0.07, 0.07, 0.07), marker: new THREE.ConeGeometry(0.17, 0.36, 20),
}
const partMats = Object.fromEntries(Object.entries(PARTS).map(([k, p]) => { const o = new THREE.Object3D(); o.position.set(...p.pos); o.rotation.set(...p.rot); o.updateMatrix(); return [k, o.matrix.clone()] }))

let S = null // current seat state
const tmp = { seatM: new THREE.Matrix4(), m: new THREE.Matrix4(), pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: new THREE.Vector3(1, 1, 1), up: new THREE.Vector3(0, 1, 0), c: new THREE.Color(), zero: new THREE.Matrix4().makeScale(0, 0, 0), white: new THREE.Color('#ffffff'), gold: new THREE.Color(SEAT_COLORS.selected) }

function disposeSeats() { if (!S) return; scene.remove(S.group); S.group.traverse((o) => o.material && o.material.dispose()); S = null }

function buildSeats(seats, maxSeats) {
  disposeSeats()
  const N = seats.length
  const group = new THREE.Group()
  const mk = (g, mat, n, cast) => { const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = cast; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m }
  const std = (r, mt) => new THREE.MeshStandardMaterial({ roughness: r, metalness: mt })
  const R = {
    cushion: mk(geo.cushion, std(0.42, 0.1), N, true), back: mk(geo.back, std(0.42, 0.1), N, true), pillow: mk(geo.pillow, std(0.75, 0), N, true), foot: mk(geo.foot, std(0.42, 0.1), N, true),
    wood: mk(geo.wood, std(0.5, 0.05), N * 2, false), lamp: mk(geo.lamp, new THREE.MeshBasicMaterial({ toneMapped: false }), N * 2, false),
    base: mk(geo.base, std(0.7, 0.3), N, true), arm: mk(geo.arm, std(0.42, 0.1), N * 2, true), marker: mk(geo.marker, new THREE.MeshBasicMaterial({ color: SEAT_COLORS.selected, toneMapped: false }), Math.max(1, maxSeats), false),
  }
  R.wood.raycast = R.lamp.raycast = R.marker.raycast = () => {}
  for (const k of ['cushion', 'back', 'pillow', 'foot', 'wood', 'lamp', 'base', 'arm']) R[k].setColorAt(0, new THREE.Color('#fff'))
  R.marker.count = 0
  scene.add(group)
  S = { group, R, seats, N, maxSeats, byId: new Map(seats.map((s) => [s.id, s])), selected: new Set(), rgb: new Float32Array(N * 3), lift: new Float32Array(N), base: seats.map((s) => new THREE.Color(statusColor(s))), hover: -1, dirty: true, hideMarkers: false }
  seats.forEach((s, i) => {
    targetColor(i, tmp.c); S.rgb.set([tmp.c.r, tmp.c.g, tmp.c.b], i * 3)
    R.pillow.setColorAt(i, tmp.c)
    const body = new THREE.Color(bodyColor(s))
    for (const k of ['cushion', 'back', 'foot']) R[k].setColorAt(i, body)
    R.base.setColorAt(i, DARK); R.arm.setColorAt(i * 2, body); R.arm.setColorAt(i * 2 + 1, body)
    R.wood.setColorAt(i * 2, WOOD); R.wood.setColorAt(i * 2 + 1, WOOD); R.lamp.setColorAt(i * 2, LAMP); R.lamp.setColorAt(i * 2 + 1, LAMP)
    writeSeat(i)
  })
  for (const r of Object.values(R)) { r.instanceMatrix.needsUpdate = true; if (r.instanceColor) r.instanceColor.needsUpdate = true; r.computeBoundingSphere() }
}

function writeSeat(i) {
  const { R, seats, lift } = S, s = seats[i], t = tmp
  t.pos.set(s.x, s.y + lift[i], s.z); t.quat.setFromAxisAngle(t.up, s.yaw); t.seatM.compose(t.pos, t.quat, t.scale)
  const put = (mesh, idx, part) => mesh.setMatrixAt(idx, t.m.multiplyMatrices(t.seatM, partMats[part]))
  put(R.cushion, i, 'cushion'); put(R.back, i, 'back'); put(R.base, i, 'base'); put(R.pillow, i, 'pillow'); put(R.foot, i, 'foot')
  put(R.arm, i * 2, 'armL'); put(R.arm, i * 2 + 1, 'armR')
  const vip = s.category === 'vip'
  vip ? (put(R.wood, i * 2, 'woodL'), put(R.wood, i * 2 + 1, 'woodR'), put(R.lamp, i * 2, 'lampL'), put(R.lamp, i * 2 + 1, 'lampR'))
    : (R.wood.setMatrixAt(i * 2, t.zero), R.wood.setMatrixAt(i * 2 + 1, t.zero), R.lamp.setMatrixAt(i * 2, t.zero), R.lamp.setMatrixAt(i * 2 + 1, t.zero))
}
function targetColor(i, out) {
  const s = S.seats[i]
  if (S.selected.has(s.id)) return out.copy(tmp.gold).multiplyScalar(1.7)
  out.copy(S.base[i])
  if (S.hover === i && s.status === 'available') out.lerp(tmp.white, 0.28)
  if (s.status !== 'available') out.multiplyScalar(s.status === 'booked' ? 0.9 : 0.8)
  return out
}
function setSelected(ids) {
  if (!S) return
  S.selected = new Set(ids)
  let n = 0; const o = new THREE.Object3D()
  for (const id of ids) {
    const s = S.byId.get(id)
    if (!s || S.hideMarkers) continue
    o.position.set(s.x, s.y + 1.62, s.z); o.rotation.set(Math.PI, 0, 0); o.updateMatrix(); S.R.marker.setMatrixAt(n++, o.matrix)
  }
  S.R.marker.count = Math.min(n, S.maxSeats); S.R.marker.instanceMatrix.needsUpdate = true; S.R.marker.computeBoundingSphere()
}
function stepSeats(dt) {
  if (!S) return
  const k = 1 - Math.exp(-dt * 12)
  let colorDirty = false, matDirty = false
  for (let i = 0; i < S.N; i++) {
    targetColor(i, tmp.c)
    const o = i * 3, dr = tmp.c.r - S.rgb[o], dg = tmp.c.g - S.rgb[o + 1], db = tmp.c.b - S.rgb[o + 2]
    if (Math.abs(dr) + Math.abs(dg) + Math.abs(db) > 0.002) {
      S.rgb[o] += dr * k; S.rgb[o + 1] += dg * k; S.rgb[o + 2] += db * k
      tmp.c.setRGB(S.rgb[o], S.rgb[o + 1], S.rgb[o + 2]); S.R.pillow.setColorAt(i, tmp.c); colorDirty = true
    }
    const s = S.seats[i]
    const goal = S.hover === i && s.status === 'available' ? HOVER_LIFT : S.selected.has(s.id) ? SELECTED_LIFT : 0
    const dl = goal - S.lift[i]
    if (Math.abs(dl) > 0.0004) { S.lift[i] += dl * k; writeSeat(i); matDirty = true }
  }
  if (colorDirty) S.R.pillow.instanceColor.needsUpdate = true
  if (matDirty) for (const k2 of ['cushion', 'back', 'pillow', 'foot', 'base', 'arm', 'wood', 'lamp']) S.R[k2].instanceMatrix.needsUpdate = true
}

// ---------- camera rig ----------
const OVERVIEW_POS = new THREE.Vector3(0, 10.8, 29), OVERVIEW_TARGET = new THREE.Vector3(0, 2.6, 10.5), OVERVIEW_FOV = 40
const SEAT_FOV_RANGE = [34, 92], TARGET_MIN = new THREE.Vector3(-6, 0.5, 3), TARGET_MAX = new THREE.Vector3(6, 6, 16), DIST_RANGE = [9, 64], PITCH_LIMIT = [-0.7, 0.8]
const UP = new THREE.Vector3(0, 1, 0)
const seatFovFor = (a) => THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(76) / 2) / Math.max(a, 0.3))), 52, 90)
const overviewPose = (a) => { const f = THREE.MathUtils.clamp(Math.pow(1.6 / Math.max(a, 0.3), 0.75), 1, 2); return { pos: OVERVIEW_TARGET.clone().add(OVERVIEW_POS.clone().sub(OVERVIEW_TARGET).multiplyScalar(f)), target: OVERVIEW_TARGET.clone() } }
const damp3 = (v, g, l, dt) => { v.x = THREE.MathUtils.damp(v.x, g.x, l, dt); v.y = THREE.MathUtils.damp(v.y, g.y, l, dt); v.z = THREE.MathUtils.damp(v.z, g.z, l, dt) }

const controls = new OrbitControls(camera, canvas)
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, rotateSpeed: 0.55, panSpeed: 0.6, enablePan: true, screenSpacePanning: false, minDistance: DIST_RANGE[0], maxDistance: DIST_RANGE[1], minPolarAngle: 0.25, maxPolarAngle: 1.42, minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25 })
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
controls.target.copy(OVERVIEW_TARGET)

const rig = { phase: 'overview', goalPos: OVERVIEW_POS.clone(), goalLook: OVERVIEW_TARGET.clone(), goalFov: OVERVIEW_FOV, fovSeat: 62, look: OVERVIEW_TARGET.clone(), baseLook: new THREE.Vector3(), yaw: 0, pitch: 0, zoomGoal: null, mode: 'overview' }
const aspect = () => canvas.clientWidth / Math.max(1, canvas.clientHeight)
const dir = new THREE.Vector3(), right = new THREE.Vector3(), aim = new THREE.Vector3(), off = new THREE.Vector3()

function setMode(mode, seat) {
  rig.mode = mode
  if (mode === 'seat' && seat) {
    const eye = getEyePosition(seat)
    rig.goalPos.set(eye.x, eye.y, eye.z); rig.baseLook.set(0, screenCentreY(), AUDITORIUM.screen.z); rig.goalLook.copy(rig.baseLook)
    rig.fovSeat = seatFovFor(aspect()); rig.goalFov = rig.fovSeat; rig.yaw = rig.pitch = 0
    if (rig.phase === 'overview' || rig.phase === 'toOverview') rig.look.copy(controls.target)
    rig.phase = 'toSeat'; controls.enabled = false
    if (S) { S.hideMarkers = true; setSelected([...S.selected]) }
  } else {
    const p = overviewPose(aspect())
    rig.goalPos.copy(p.pos); rig.goalLook.copy(p.target); rig.goalFov = OVERVIEW_FOV
    if (rig.phase !== 'overview') { rig.phase = 'toOverview'; controls.enabled = false }
    if (S) { S.hideMarkers = false; setSelected([...S.selected]) }
  }
}
function resetView() {
  if (rig.mode === 'seat') { rig.yaw = rig.pitch = 0; rig.fovSeat = seatFovFor(aspect()); return }
  const p = overviewPose(aspect())
  rig.look.copy(controls.target); rig.goalPos.copy(p.pos); rig.goalLook.copy(p.target); rig.goalFov = OVERVIEW_FOV; rig.zoomGoal = null; rig.phase = 'toOverview'; controls.enabled = false
}
function zoom(dirn) {
  const f = dirn > 0 ? 0.78 : 1.28
  if (rig.phase === 'seat' || rig.phase === 'toSeat') rig.fovSeat = THREE.MathUtils.clamp(rig.fovSeat * f, ...SEAT_FOV_RANGE)
  else rig.zoomGoal = THREE.MathUtils.clamp((rig.zoomGoal ?? camera.position.distanceTo(controls.target)) * f, ...DIST_RANGE)
}

// drag to look around while seated
let lookLast = null
canvas.addEventListener('pointerdown', (e) => { lookLast = { x: e.clientX, y: e.clientY } })
window.addEventListener('pointermove', (e) => {
  if (!lookLast || rig.mode !== 'seat' || rig.phase !== 'seat') return
  rig.yaw += (e.clientX - lookLast.x) * 0.0035
  rig.pitch = THREE.MathUtils.clamp(rig.pitch + (e.clientY - lookLast.y) * 0.0035, PITCH_LIMIT[0], PITCH_LIMIT[1])
  lookLast = { x: e.clientX, y: e.clientY }
})
window.addEventListener('pointerup', () => { lookLast = null })
window.addEventListener('pointercancel', () => { lookLast = null })

function stepRig(dt) {
  const p = rig.phase
  if (p === 'toSeat' || p === 'toOverview') {
    damp3(camera.position, rig.goalPos, 3.4, dt); damp3(rig.look, rig.goalLook, 3.4, dt)
    camera.fov = THREE.MathUtils.damp(camera.fov, rig.goalFov, 3.4, dt); camera.updateProjectionMatrix(); camera.lookAt(rig.look)
    if (camera.position.distanceTo(rig.goalPos) < 0.04 && rig.look.distanceTo(rig.goalLook) < 0.04 && Math.abs(camera.fov - rig.goalFov) < 0.15) {
      camera.position.copy(rig.goalPos); rig.look.copy(rig.goalLook); camera.fov = rig.goalFov; camera.updateProjectionMatrix()
      if (p === 'toSeat') rig.phase = 'seat'
      else { controls.target.copy(OVERVIEW_TARGET); camera.lookAt(OVERVIEW_TARGET); rig.phase = 'overview'; controls.enabled = true }
    }
  } else if (p === 'seat') {
    dir.copy(rig.baseLook).sub(camera.position).normalize(); dir.applyAxisAngle(UP, rig.yaw); right.crossVectors(dir, UP).normalize(); dir.applyAxisAngle(right, rig.pitch)
    aim.copy(camera.position).addScaledVector(dir, 10); damp3(rig.look, aim, 9, dt); camera.lookAt(rig.look)
    const f = THREE.MathUtils.damp(camera.fov, rig.fovSeat, 8, dt)
    if (Math.abs(f - camera.fov) > 0.001) { camera.fov = f; camera.updateProjectionMatrix() }
  } else {
    controls.target.clamp(TARGET_MIN, TARGET_MAX)
    if (rig.zoomGoal != null) {
      off.copy(camera.position).sub(controls.target)
      const next = THREE.MathUtils.damp(off.length(), rig.zoomGoal, 8, dt)
      off.setLength(next); camera.position.copy(controls.target).add(off)
      if (Math.abs(next - rig.zoomGoal) < 0.02) rig.zoomGoal = null
    }
    controls.update()
  }
}

// ---------- tap to pick ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
const tip = document.getElementById('tip')
let tipTimer = 0
function showTip(s) {
  const label = s.status === 'available' ? CATEGORY_LABEL[s.category] : s.status === 'booked' ? 'Already booked' : 'Not available for this ticket'
  tip.innerHTML = `<b>Row ${s.row} · Seat ${s.number}</b><span>${label}${s.status === 'available' && s.price > 0 ? ` · <i>KWD ${s.price.toFixed(3)}</i>` : ''}</span>`
  tip.style.opacity = '1'; clearTimeout(tipTimer); tipTimer = setTimeout(() => { tip.style.opacity = '0' }, 1800)
}
let down = null
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() } })
canvas.addEventListener('pointerup', (e) => {
  if (!down || !S) return
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null
  if (moved > 8 || dt > 600 || rig.mode === 'seat') return
  const r = canvas.getBoundingClientRect()
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1))
  ray.setFromCamera(ndc, camera)
  const hits = ray.intersectObjects([S.R.cushion, S.R.back, S.R.pillow, S.R.foot], false).filter((h) => h.instanceId != null)
  if (!hits.length) return
  const s = S.seats[hits[0].instanceId]
  S.hover = hits[0].instanceId; setTimeout(() => { if (S) S.hover = -1 }, 600)
  showTip(s)
  if (s.status === 'available') post({ type: 'toggle', id: s.id })
})

// ---------- resize / loop / messages ----------
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!w || !h) return
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
  if (rig.phase === 'overview' && !rig.__placed) { const p = overviewPose(w / h); camera.position.copy(p.pos); camera.lookAt(OVERVIEW_TARGET); controls.update() }
}
window.addEventListener('resize', resize)
let last = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const dt = Math.min((now - last) / 1000, 0.05); last = now
  stepRig(dt); stepSeats(dt)
  renderer.render(scene, camera)
  stepTrailer()
}

// ---------- trailer on the screen ----------
// The website projects the YouTube embed onto the screen with CSS matrix3d; same here: the four screen corners are
// projected through the camera each frame and a homography maps the 1280x720 player onto them.
const TV_W = 1280, TV_H = Math.round(TV_W * AUDITORIUM.screen.height / AUDITORIUM.screen.width)
const tv = { el: null, frame: null, id: null }
const tvCorners = () => {
  const { screen } = AUDITORIUM, hw = screen.width / 2, z = screen.z + 0.5
  return [[-hw, screen.bottom + screen.height], [hw, screen.bottom + screen.height], [hw, screen.bottom], [-hw, screen.bottom]].map(([x, y]) => new THREE.Vector3(x, y, z))
}
function homography(src, dst) {
  const a = [], b = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i]
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u)
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v)
  }
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    ;[a[c], a[p]] = [a[p], a[c]]; ;[b[c], b[p]] = [b[p], b[c]]
    for (let r = 0; r < 8; r++) if (r !== c) { const f = a[r][c] / a[c][c]; for (let k = c; k < 8; k++) a[r][k] -= f * a[c][k]; b[r] -= f * b[c] }
  }
  return b.map((v, i) => v / a[i][i])
}
function stepTrailer() {
  if (!tv.el) return
  const w = canvas.clientWidth, h = canvas.clientHeight
  const pts = tvCorners().map((p) => p.project(camera))
  if (pts.some((p) => p.z > 1)) { tv.el.style.opacity = 0; return }
  const dst = pts.map((p) => [(p.x * 0.5 + 0.5) * w, (-p.y * 0.5 + 0.5) * h])
  const [a, b, c, d, e, f, g, hh] = homography([[0, 0], [TV_W, 0], [TV_W, TV_H], [0, TV_H]], dst)
  tv.el.style.transform = 'matrix3d(' + [a, d, 0, g, b, e, 0, hh, 0, 0, 1, 0, c, f, 0, 1].join(',') + ')'
  tv.el.style.opacity = 1
}
function playTrailer(id) {
  stopTrailer()
  if (!id) return
  tv.id = id
  tv.el = document.createElement('div')
  tv.el.style.cssText = 'position:absolute;left:0;top:0;width:' + TV_W + 'px;height:' + TV_H + 'px;transform-origin:0 0;overflow:hidden;background:#000;pointer-events:none;opacity:0'
  const ifr = document.createElement('iframe')
  ifr.style.cssText = 'position:absolute;left:0;width:100%;height:720px;top:' + Math.round((TV_H - 720) / 2) + 'px;border:0;pointer-events:none'
  ifr.allow = 'autoplay; encrypted-media'
  ifr.referrerPolicy = 'strict-origin-when-cross-origin'
  ifr.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&cc_load_policy=0&fs=0&disablekb=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin)
  ifr.onload = () => { ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*') }
  tv.frame = ifr; tv.el.appendChild(ifr); document.body.appendChild(tv.el)
  post({ type: 'trailer', playing: true })
}
function stopTrailer() {
  if (tv.el) { tv.el.remove(); tv.el = null; tv.frame = null; tv.id = null; post({ type: 'trailer', playing: false }) }
}
window.addEventListener('message', (e) => {
  let d = e.data
  if (typeof d === 'string') { try { d = JSON.parse(d) } catch (x) { return } }
  if (!d || !tv.frame) return
  const st = d.event === 'onStateChange' ? d.info : (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number' ? d.info.playerState : null)
  if (st === 0 || st === 2) stopTrailer()
})

let currentSeats = []
window.__seat3d = (msg) => {
  try {
    if (msg.type === 'init') {
      const { seats, rowsMeta } = layoutSeats(msg.seats)
      currentSeats = seats
      buildRoom(rowsMeta, seats); buildSeats(seats, msg.maxSeats); setSelected(msg.selected || [])
      const p = overviewPose(aspect()); camera.position.copy(p.pos); camera.fov = OVERVIEW_FOV; camera.updateProjectionMatrix(); controls.target.copy(OVERVIEW_TARGET); camera.lookAt(OVERVIEW_TARGET); controls.update()
      rig.phase = 'overview'; rig.mode = 'overview'; controls.enabled = true; rig.__placed = true
      post({ type: 'ready' })
    } else if (msg.type === 'selected') setSelected(msg.ids)
    else if (msg.type === 'mode') setMode(msg.mode, currentSeats.find((s) => s.id === msg.seatId))
    else if (msg.type === 'zoom') zoom(msg.dir)
    else if (msg.type === 'reset') resetView()
    else if (msg.type === 'trailer') (msg.id ? playTrailer(msg.id) : stopTrailer())
  } catch (err) { post({ type: 'error', message: String(err && err.message || err) }) }
}
resize(); requestAnimationFrame(loop)
post({ type: 'loaded' })
