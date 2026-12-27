import * as THREE from 'three'

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const COMP = { STEM: 0, LEAF: 1, CENTRE: 2, PETAL: 3, SEPAL: 4 }

function rng32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

class Picker {
  constructor(entries, rnd) {
    this.entries = entries
    this.rnd = rnd
    this.bag = []
  }
  refill() {
    const b = this.entries.slice()
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(this.rnd() * (i + 1))
      ;[b[i], b[j]] = [b[j], b[i]]
    }
    this.bag.push(...b)
  }
  next(maxAspect = Infinity, preferId = null) {
    if (this.bag.length < 24) this.refill()
    if (preferId !== null) {
      const idx = this.bag.findIndex((e) => e.id === preferId && e.aspect <= maxAspect)
      if (idx >= 0) return this.bag.splice(idx, 1)[0]
      const direct = this.entries.find((e) => e.id === preferId && e.aspect <= maxAspect)
      if (direct) return direct
    }
    for (let i = 0; i < 24; i++) {
      if (this.bag[i].aspect <= maxAspect) return this.bag.splice(i, 1)[0]
    }
    return null
  }
}

const lerpColor = (stops, t) => {
  t = THREE.MathUtils.clamp(t, 0, 1)
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i]
      return new THREE.Color(c0).lerp(new THREE.Color(c1), (t - t0) / (t1 - t0))
    }
  }
  return new THREE.Color(stops[stops.length - 1][1])
}

const E = 1e-3

function layLine(ctx, { S, line, next, t0, t1, fill = 1.3, minH = 0.012, maxH = 1, gap = 0.2, hScale = () => 1, preferAt, decorate }) {
  const { picker, rnd } = ctx
  const at = (t, pose = 1) => S(...line(t), pose)
  const speed = (t) => at(t).distanceTo(at(t + E)) / E
  const heightAt = (t) => {
    if (!next) return hScale(t)
    const P = at(t), T = at(t + E).sub(at(t - E)).normalize()
    const d = S(...next(t), 1).sub(P)
    d.addScaledVector(T, -d.dot(T))
    return Math.min(maxH, d.length() * fill * hScale(t))
  }
  let t = t0 + rnd() * 0.05 * (t1 - t0)
  let guard = 0
  while (t < t1 && guard++ < 500) {
    const sp = speed(t)
    if (sp < 1e-5) break
    const h = heightAt(t) * (0.92 + rnd() * 0.16)
    if (h < minH) { t += (minH * 2.5) / sp; continue }
    const preferId = preferAt ? preferAt(t) : null
    const ph = picker.next(((t1 - t) * sp) / h, preferId)
    if (!ph) break
    const len = ph.aspect * h
    let dt = len / sp
    dt = len / speed(t + dt / 2)
    if (t + dt > t1) break
    pushWord(ctx, { S, line, ta: t, tb: t + dt, h, ph, decorate })
    t += dt + (gap * h) / sp
  }
}

function pushWord(ctx, { S, line, ta, tb, h, ph, decorate }) {
  const tc = (ta + tb) / 2
  const [ac, bc] = line(tc)
  const poses = [0, 1].map((pose) => {
    const Pa = S(...line(ta), pose), Pb = S(...line(tb), pose)
    const P = S(ac, bc, pose)
    const Su = S(ac + E, bc, pose).sub(S(ac - E, bc, pose)).multiplyScalar(1 / (2 * E))
    const Sv = S(ac, bc + E, pose).sub(S(ac, bc - E, pose)).multiplyScalar(1 / (2 * E))
    const T = Pb.clone().sub(Pa).normalize()
    if (!isFinite(T.x) || T.lengthSq() < 0.5) T.set(1, 0, 0)
    const N = Su.clone().cross(Sv)
    if (N.lengthSq() < 1e-14) N.set(0, 0, 1)
    N.normalize().addScaledVector(T, -N.dot(T)).normalize()

    const cx = N.dot(Pa.clone().add(Pb).multiplyScalar(0.5).sub(P))
    const qa = Sv.dot(T), qb = -Su.dot(T)
    const Wq = Su.clone().multiplyScalar(qa).addScaledVector(Sv, qb)
    let cy = 0
    if (Wq.length() > 1e-9) {
      const s = h / 2 / Wq.length()
      const Pl = S(ac + qa * s, bc + qb * s, pose)
      const Pr = S(ac - qa * s, bc - qb * s, pose)
      cy = N.dot(Pl.add(Pr).multiplyScalar(0.5).sub(P))
    }
    return { P, T, N, cx, cy, len: Pa.distanceTo(Pb) }
  })
  const w = { pose: poses, h, ph, tc, ab: [ac, bc] }
  decorate(w)
  ctx.out.push(w)
}

function pack(words, rnd) {
  const n = words.length
  const A = (k) => new Float32Array(n * k)
  const at = {
    iPos0: A(3), iPos1: A(3), iTan0: A(3), iTan1: A(3), iNrm0: A(3), iNrm1: A(3), iHinge: A(3),
    iUV: A(4), iShape: A(4), iFrom: A(4), iColor: A(4), iMeta: A(4),
  }
  const pickPos = A(3)
  const pickTan = A(3)
  const pickNrm = A(3)
  const pickSize = A(2)
  const pickComp = new Uint8Array(n)
  const pickPhrase = new Uint16Array(n)
  words.forEach((w, i) => {
    const [p0, p1] = w.pose
    p0.P.toArray(at.iPos0, i * 3); p1.P.toArray(at.iPos1, i * 3)
    p1.P.toArray(pickPos, i * 3)
    p1.T.toArray(pickTan, i * 3)
    p1.N.toArray(pickNrm, i * 3)
    pickSize[i * 2] = p1.len
    pickSize[i * 2 + 1] = w.h
    pickComp[i] = w.comp
    pickPhrase[i] = w.ph.id
    p0.T.toArray(at.iTan0, i * 3); p1.T.toArray(at.iTan1, i * 3)
    p0.N.toArray(at.iNrm0, i * 3); p1.N.toArray(at.iNrm1, i * 3)
    w.hinge.toArray(at.iHinge, i * 3)
    at.iUV.set(w.ph.uv, i * 4)
    at.iShape.set([p1.len, w.h, p1.cx, p1.cy], i * 4)

    const a = rnd() * Math.PI * 2, el = (rnd() - 0.35) * 1.25, rad = 2.0 + rnd() * 5.2
    at.iFrom.set([Math.cos(a) * Math.cos(el) * rad, Math.sin(el) * rad, Math.sin(a) * Math.cos(el) * rad, w.delay], i * 4)
    at.iColor.set([w.color.r, w.color.g, w.color.b, rnd()], i * 4)
    at.iMeta.set([w.comp, w.open ?? 0, w.sway ?? 0, w.ph.id], i * 4)
  })
  return { attributes: at, pickPos, pickTan, pickNrm, pickSize, pickComp, pickPhrase }
}

const DEG = Math.PI / 180
const GOLDEN = 137.50776 * DEG
const clamp = THREE.MathUtils.clamp
const smooth = THREE.MathUtils.smoothstep

export const THEMES = {
  rose: {
    petal: [[0, '#3f0619'], [0.2, '#7c0f38'], [0.42, '#bf1f5c'], [0.64, '#e4517f'], [0.84, '#f594b1'], [1, '#fcd6df']],
    innerPetal: [[0, '#4a0626'], [0.4, '#9a1050'], [0.75, '#d43c78'], [1, '#f287ac']],
    edge: [[0, '#f6a9bf'], [0.55, '#fbc9d3'], [1, '#f1cf9f']],
    centre: [[0, '#fbedc8'], [0.5, '#ecc58a'], [1, '#c9607f']],
    tints: ['#9e0f3e', '#c2187a', '#f7c8d2', '#f2d9bf'],
  },
  crimson: {
    petal: [[0, '#2a020a'], [0.22, '#68061a'], [0.46, '#a50e2b'], [0.7, '#d12645'], [0.88, '#eb5c72'], [1, '#f8b2bd']],
    innerPetal: [[0, '#31020d'], [0.4, '#7a0822'], [0.75, '#b81a39'], [1, '#df4862']],
    edge: [[0, '#ea798d'], [0.55, '#f5acb8'], [1, '#f2cfaf']],
    centre: [[0, '#fce9c8'], [0.5, '#e8b67a'], [1, '#b6344d']],
    tints: ['#7e061f', '#b31232', '#f19aa8', '#eed2b8'],
  },
  blush: {
    petal: [[0, '#4d1a2e'], [0.22, '#913c5c'], [0.46, '#c76889'], [0.7, '#e89ab4'], [0.88, '#f7c7d6'], [1, '#fff0f4']],
    innerPetal: [[0, '#5a2038'], [0.4, '#a64d70'], [0.75, '#d97fa1'], [1, '#f4b5cb']],
    edge: [[0, '#fad1df'], [0.55, '#fde4ec'], [1, '#f6dec3']],
    centre: [[0, '#fff5dc'], [0.5, '#f0d39d'], [1, '#d1829c']],
    tints: ['#a33a62', '#d26b92', '#fbe1ea', '#f5e4cf'],
  },
  gold: {
    petal: [[0, '#3d2105'], [0.22, '#78460e'], [0.46, '#b5741e'], [0.7, '#dfa442'], [0.88, '#f5ce7d'], [1, '#fff0c4']],
    innerPetal: [[0, '#472808'], [0.4, '#8d5514'], [0.75, '#ca8b2e'], [1, '#ecc06b']],
    edge: [[0, '#f5cf84'], [0.55, '#fbe4ad'], [1, '#fff6dc']],
    centre: [[0, '#fff9e6'], [0.5, '#f4d284'], [1, '#c9783a']],
    tints: ['#8d4c10', '#c88726', '#fae1a5', '#f7ecd0'],
  },
}

const FOLIAGE_PAL = {
  stem: [[0, '#0d3524'], [0.5, '#1d6a45'], [1, '#4f9d6e']],
  leaf: [[0, '#13492f'], [0.45, '#2f8f5c'], [1, '#a8d8b0']],
  sepal: [[0, '#164a31'], [1, '#86c196']],
}

export const STEM = {
  P0: v3(0, 0, 0),
  P1: v3(0.65, 1.8, -0.35),
  P2: v3(-0.5, 3.5, 0.35),
  P3: v3(0.05, 4.9, 0.1),
}

export function buildFlower(entries, { seed = 11, density = 1, theme = 'rose' } = {}) {
  const th = THEMES[theme] || THEMES.rose
  const PAL = { ...th, ...FOLIAGE_PAL }
  const TINTS = th.tints.map((c) => new THREE.Color(c))
  const rnd = rng32(seed)
  const ctx = { rnd, picker: new Picker(entries, rnd), out: [] }
  const idIly = entries.find((e) => e.text === 'I Love You')?.id ?? null
  const idHindi = entries.find((e) => e.lang === 'Hindi')?.id ?? null
  const sp = (x) => x / Math.sqrt(density)

  const stemCurve = new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3)
  const headBase = STEM.P3.clone()
  const axis = STEM.P3.clone().sub(STEM.P2).normalize().lerp(v3(0, 1, 0), 0.55).normalize()
  const headQ = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), axis)
  const headM = new THREE.Matrix4().compose(headBase, headQ, v3(1, 1, 1))
  const toWorld = (p) => p.applyMatrix4(headM)
  const sway = (P) => clamp(P.y / headBase.y, 0, 1.3)

  const SEG = 300
  const frames = { normals: [], binormals: [] }
  {
    let Nn = v3(1, 0, 0)
    for (let i = 0; i <= SEG; i++) {
      const T = stemCurve.getTangent(i / SEG).normalize()
      Nn = Nn.clone().addScaledVector(T, -Nn.dot(T)).normalize()
      frames.normals.push(Nn)
      frames.binormals.push(T.clone().cross(Nn).normalize())
    }
  }
  const stemR = (t) => 0.075 + 0.045 * Math.pow(1 - t, 1.4) + 0.06 * Math.pow(1 - smooth(t, 0, 0.05), 2)
  const stemS = (rScale) => (t, ang) => {
    const tt = clamp(t, 0, 1)
    const C = stemCurve.getPoint(tt)
    const i = Math.round(tt * SEG)
    const r = stemR(tt) * rScale
    return C.addScaledVector(frames.normals[i], Math.cos(ang) * r).addScaledVector(frames.binormals[i], Math.sin(ang) * r)
  }
  for (const L of [{ n: 9, r: 1, tw: 1.7, c: 1 }, { n: 7, r: 0.7, tw: -1.25, c: 0.6 }]) {
    const S = stemS(L.r)
    for (let s = 0; s < L.n; s++) {
      const a0 = (s / L.n) * Math.PI * 2 + rnd() * 0.25
      layLine(ctx, {
        S, line: (t) => [t, a0 + L.tw * Math.PI * 2 * t],
        next: (t) => [t, a0 + (Math.PI * 2) / L.n + L.tw * Math.PI * 2 * t],
        t0: 0.004, t1: 0.995, fill: 1.2, maxH: 0.14,
        preferAt: L.n === 9 && s === 0 ? (t) => (t < 0.12 ? idIly : t < 0.22 ? idHindi : null) : undefined,
        decorate: (w) => {
          const c = lerpColor(PAL.stem, w.tc + (rnd() - 0.5) * 0.18).multiplyScalar(L.c * (1 - 0.45 * smooth(w.tc, 0.85, 1)))
          Object.assign(w, { comp: COMP.STEM, color: c, delay: w.tc, hinge: w.pose[1].P.clone(), sway: sway(w.pose[1].P) })
        },
      })
    }
  }

  const leaves = [
    { t: 0.24, az: 205, L: 2.05, W: 0.6, elev: [80, 26], droop: [4, 46], fold: [1.2, 0.34], twist: 0.35 },
    { t: 0.43, az: 28, L: 1.8, W: 0.54, elev: [82, 30], droop: [4, 42], fold: [1.2, 0.3], twist: -0.4 },
    { t: 0.62, az: 118, L: 1.32, W: 0.42, elev: [84, 36], droop: [4, 36], fold: [1.2, 0.34], twist: 0.3 },
  ]
  leaves.forEach((lf, li) => {
    const base = stemCurve.getPoint(lf.t)
    const D = v3(Math.cos(lf.az * DEG), 0, Math.sin(lf.az * DEG))
    base.addScaledVector(D, stemR(lf.t) * 0.8)
    const up = v3(0, 1, 0), Lt = D.clone().cross(up).normalize()
    const N = 72
    const mid = [0, 1].map((pose) => {
      const arr = []
      let x = 0, y = 0
      for (let i = 0; i <= N; i++) {
        const e = (lf.elev[pose] - lf.droop[pose] * Math.pow(i / N, 1.4)) * DEG
        arr.push([x, y, e])
        x += (Math.cos(e) * lf.L) / N
        y += (Math.sin(e) * lf.L) / N
      }
      return arr
    })
    const shape = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.62))), 0.85)
    const S = (u, v, pose) => {
      const f = clamp(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i
      const A = mid[pose][i], B = mid[pose][i + 1]
      const x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k, e = A[2] + (B[2] - A[2]) * k
      const nUp = D.clone().multiplyScalar(-Math.sin(e)).addScaledVector(up, Math.cos(e))
      const tw = lf.twist * u
      const lat = Lt.clone().multiplyScalar(Math.cos(tw)).addScaledVector(nUp, Math.sin(tw))
      const nn = Lt.clone().multiplyScalar(-Math.sin(tw)).addScaledVector(nUp, Math.cos(tw))
      const w = lf.W * shape(u) * (pose === 0 ? 0.4 : 1)
      return base.clone().addScaledVector(D, x).addScaledVector(up, y).addScaledVector(lat, v * w)
        .addScaledVector(nn, lf.fold[pose] * Math.abs(v) * w * 0.8 + 0.04 * lf.W * Math.sin(u * 11 + v * 3) * v * v)
    }
    const hinge = S(0, 0, 1)
    const deco = (kind) => (w) => {
      const [u, v] = w.ab
      const tone = kind === 'rib' ? 0.92 : kind === 'edge' ? 0.85 : 0.38 + 0.5 * Math.abs(v)
      const c = lerpColor(PAL.leaf, tone + (rnd() - 0.5) * 0.1)
      if (kind === 'rib') c.multiplyScalar(1.1)
      Object.assign(w, {
        comp: COMP.LEAF, color: c, hinge, sway: sway(hinge),
        leafIdx: li, leafSide: kind === 'vein' ? Math.sign(v) || 1 : 0, leafKind: kind, leafU: u, leafV: Math.abs(v),
        delay: clamp(li * 0.14 + u * 0.5 + Math.abs(v) * 0.16 + rnd() * 0.08, 0, 1), open: li * 0.2,
      })
    }
    layLine(ctx, { S, line: (t) => [t, 0], t0: 0.02, t1: 0.97, hScale: (t) => 0.035 + 0.045 * Math.sin(Math.PI * Math.min(1, t * 1.2)), decorate: deco('rib') })
    const veins = Math.round(30 * Math.sqrt(density)), kk = 0.38, du = 0.98 / veins
    for (const side of [-1, 1]) {
      for (let j = 0; j < veins; j++) {
        const u0 = j * du + 0.02
        const heroLeaf = li === 1 && side === 1 && j === Math.floor(veins * 0.36)
        const heroLeaf2 = li === 1 && side === 1 && j === Math.floor(veins * 0.48)
        layLine(ctx, {
          S, line: (t) => [u0 + kk * t, side * t], next: (t) => [u0 + du + kk * t, side * t],
          t0: 0.07, t1: Math.min(0.93, (0.995 - u0) / kk), fill: 1.2, minH: 0.014, maxH: 0.12,
          preferAt: heroLeaf ? (t) => (t > 0.24 && t < 0.58 ? idIly : null) : heroLeaf2 ? (t) => (t > 0.24 && t < 0.58 ? idHindi : null) : undefined,
          decorate: deco('vein'),
        })
      }

      layLine(ctx, { S, line: (t) => [t, side * 0.985], t0: 0.03, t1: 0.985, hScale: () => 0.045, gap: 0.12, decorate: deco('edge') })
    }
  })

  const petalShape = (u) => {
    const x = 2 * Math.pow(clamp(u, 0, 1), 1.3) - 1
    return Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 2.4)))
  }
  const sepalShape = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.55))), 1.1)

  function petalGuide(P) {
    const N = 64
    const er = v3(Math.cos(P.theta), 0, Math.sin(P.theta))
    const cl = [0, 1].map((pose) => {
      const phi = P.phi[pose] * DEG, bend = P.bend[pose] * DEG
      const arr = []
      let rho = 0, y = 0
      for (let k = 0; k <= N; k++) {
        const a = phi + bend * Math.pow(k / N, 1.5)
        arr.push([rho, y, a])
        rho += (Math.sin(a) * P.L) / N
        y += (Math.cos(a) * P.L) / N
      }
      return arr
    })
    const up = v3(0, 1, 0)
    return (u, v, pose) => {
      const f = clamp(u, 0, 1) * N, k = Math.min(N - 1, Math.floor(f)), q = f - k
      const A = cl[pose][k], B = cl[pose][k + 1]
      const rho = P.r0 + A[0] + (B[0] - A[0]) * q, y = A[1] + (B[1] - A[1]) * q, a = A[2] + (B[2] - A[2]) * q
      const w = P.W * P.shape(u)
      const s = v * w

      const Rw = Math.max(rho, 0.1) / Math.max(P.wrap[pose], 0.05)
      const al = clamp(s / Rw, -2.6, 2.6)
      const c = er.clone().multiplyScalar(rho - Rw)
      const ea = v3(Math.cos(P.theta + al), 0, Math.sin(P.theta + al))
      const nin = ea.clone().multiplyScalar(-Math.cos(a)).addScaledVector(up, Math.sin(a))
      const cup = P.cup[pose] * w * v * v * (0.4 + 0.6 * u)
      const roll = P.roll[pose] * w * (smooth(u, 0.45, 1) * Math.pow(Math.abs(v), 2.5) + 0.45 * smooth(u, 0.8, 1))
      const ruffle = 0.05 * P.W * Math.sin(u * 11 + v * 4 + P.seed) * v * v * u
      return toWorld(c.addScaledVector(ea, Rw).addScaledVector(up, y + P.lift).addScaledVector(nin, cup - roll + ruffle))
    }
  }

  function drawPetal(P, comp, palette, k, dBase, openDelay) {
    const S = petalGuide(P)

    const tint = TINTS[Math.floor(rnd() * TINTS.length)], tintAmt = comp === COMP.PETAL ? 0.12 + rnd() * 0.22 : 0
    const hinge = S(0, 0, 1)
    const K = Math.round(clamp((2 * P.W) / sp(0.078), 5, 34))
    const sheets = k > 0.35 || comp === COMP.SEPAL ? [0, 1] : [0]
    for (const sheet of sheets) {
      const off = -0.024 * P.W
      const Ss = sheet
        ? (u, v, pose) => {
            const p = S(u, v, pose)
            const n = S(u + 1e-3, v, pose).sub(S(u - 1e-3, v, pose)).cross(S(u, v + 1e-3, pose).sub(S(u, v - 1e-3, pose))).normalize()
            return p.addScaledVector(n, off)
          }
        : S
      for (let j = 0; j < K; j++) {
        const v0 = -1 + ((j + 0.5 + sheet * 0.5) * 2) / K
        if (v0 >= 0.999) continue
        layLine(ctx, {
          S: Ss, line: (t) => [t, v0], next: (t) => [t, v0 + 2 / K], t0: 0.03, t1: 0.985,
          fill: 1.26, minH: 0.012, maxH: 0.13,
          decorate: (w) => {
            const u = w.tc
            const tone = 0.06 + u * 0.78 + Math.abs(v0) * 0.08 + (rnd() - 0.5) * 0.12
            const c = lerpColor(palette, tone)
            c.lerp(tint, tintAmt).multiplyScalar((0.55 + 0.45 * smooth(u, 0, 0.55)) * (sheet ? 0.55 : 1))
            Object.assign(w, { comp, color: c, hinge, delay: clamp(dBase + u * 0.06 + rnd() * 0.04, 0, 1), open: openDelay, sway: 1, aux: k })
          },
        })
      }
    }

    for (const side of [-1, 1]) {
      layLine(ctx, {
        S, line: (t) => [t, side * 0.975], t0: 0.04, t1: 0.995, hScale: () => (comp === COMP.SEPAL ? 0.04 : 0.032 + 0.03 * k), gap: 0.1,
        decorate: (w) => {
          const c = comp === COMP.SEPAL ? lerpColor(PAL.sepal, 0.9) : lerpColor(PAL.edge, rnd() * 0.7 + 0.3 * w.tc).lerp(tint, tintAmt).multiplyScalar(0.62 + 0.18 * k)
          Object.assign(w, { comp, color: c, hinge, delay: clamp(dBase + 0.03 + w.tc * 0.05, 0, 1), open: openDelay, sway: 1, aux: k })
        },
      })
    }
  }

  for (let i = 0; i < 5; i++) {
    drawPetal({
      theta: (i / 5) * Math.PI * 2 + 0.3, r0: 0.34, L: 1.05 + rnd() * 0.2, W: 0.3, lift: -0.12, seed: rnd() * 6, shape: sepalShape,
      phi: [12, 118 + rnd() * 10], bend: [-14, 26], wrap: [0.9, 0.2], cup: [0.6, 0.3], roll: [0, 0],
    }, COMP.SEPAL, PAL.sepal, 0.5, 0.16 + rnd() * 0.06, rnd() * 0.04)
  }

  const NP = 72
  for (let i = 0; i < NP; i++) {
    const k = i / (NP - 1)
    const j = () => (rnd() - 0.5)
    drawPetal({
      theta: i * GOLDEN + j() * 0.15,
      r0: 0.26 + 0.34 * k,
      L: (0.5 + 1.9 * Math.pow(k, 0.75)) * (0.92 + rnd() * 0.16),
      W: (0.34 + 0.98 * Math.pow(k, 0.62)) * (0.9 + rnd() * 0.2),
      lift: 0.16 * (1 - k) - 0.04,
      seed: rnd() * 6,
      shape: petalShape,
      phi: [3 + 16 * k, 5 + 100 * Math.pow(k, 1.3) + j() * 10],
      bend: [-(8 + 58 * Math.pow(k, 1.2)), -14 + 52 * k + j() * 8],
      wrap: [1.0, Math.max(0.12, 0.95 - 0.8 * k)],
      cup: [1.0, 0.95 - 0.5 * k],
      roll: [0, 0.4 * k],
    }, COMP.PETAL, k < 0.3 ? PAL.innerPetal : PAL.petal, k,
    (1 - k) * 0.66, clamp((1 - k) * 0.72 + rnd() * 0.05, 0, 1))
  }

  const domes = [
    { R: 0.27, hgt: 0.16, lift: 0.08, arms: 5, turns: 3.6, dir: 1 },
    { R: 0.17, hgt: 0.12, lift: 0.17, arms: 4, turns: 2.6, dir: -1 },
  ]
  domes.forEach((d, di) => {
    const dome = (r) => d.hgt * Math.pow(Math.max(0, 1 - (r / d.R) ** 2), 0.7)
    const S = (r, ang) => toWorld(v3(r * Math.cos(ang), d.lift + dome(r), r * Math.sin(ang)))
    for (let a = 0; a < d.arms; a++) {
      const a0 = (a / d.arms) * Math.PI * 2 + di
      layLine(ctx, {
        S,
        line: (t) => [d.R * t, a0 + d.dir * d.turns * Math.PI * 2 * t],
        next: (t) => [d.R * t, a0 + (d.dir * Math.PI * 2) / d.arms + d.dir * d.turns * Math.PI * 2 * t],
        t0: 0.06, t1: 0.99, fill: 1.25, minH: 0.006, maxH: 0.05,
        hScale: (t) => 0.55 + 0.45 * t,
        decorate: (w) => {
          const t = w.ab[0] / d.R
          const c = lerpColor(PAL.centre, t * 0.9 + (rnd() - 0.5) * 0.12).multiplyScalar(0.8 + 0.2 * t)
          Object.assign(w, { comp: COMP.CENTRE, color: c, hinge: w.pose[1].P.clone(), delay: clamp(0.92 - t * 0.14 - di * 0.02 + rnd() * 0.02, 0, 1), sway: 1 })
        },
      })
    }
  })

  const { attributes, pickPos, pickTan, pickNrm, pickSize, pickComp, pickPhrase } = pack(ctx.out, rnd)
  const langs = new Set(ctx.out.map((w) => w.ph.lang))

  const hasLeafOccluder = (idx, px, py, pz, dx, dy, dz) => {
    for (let k = 0; k < ctx.out.length; k++) {
      if (k === idx) continue
      const m = k * 3
      const vx = pickPos[m] - px, vy = pickPos[m + 1] - py, vz = pickPos[m + 2] - pz
      const along = vx * dx + vy * dy + vz * dz
      if (along <= 0.05 || along >= 1.6) continue
      const perpSq = vx * vx + vy * vy + vz * vz - along * along
      const rad = 0.11 + along * 0.08
      if (perpSq < rad * rad) return true
    }
    return false
  }

  const pickBestLeafSpot = (targetId, anchor = null, requiredLeaf = null) => {
    if (targetId == null) return null
    const cands = []
    for (let i = 0; i < ctx.out.length; i++) {
      if (pickComp[i] !== COMP.LEAF || pickPhrase[i] !== targetId) continue
      const meta = ctx.out[i]
      if (requiredLeaf !== null && meta.leafIdx !== requiredLeaf) continue
      const j = i * 3
      const px = pickPos[j], py = pickPos[j + 1], pz = pickPos[j + 2]
      const tx = pickTan[j], ty = pickTan[j + 1], tz = pickTan[j + 2]
      const nx = pickNrm[j], ny = pickNrm[j + 1], nz = pickNrm[j + 2]
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx
      const bLen = Math.hypot(bx, by, bz) || 1
      const upVec = new THREE.Vector3(bx / bLen, by / bLen, bz / bLen)
      const face = ny >= 0 ? 1 : -1
      const dx = nx * face, dy = ny * face, dz = nz * face
      if (dy < 0.2) continue

      const len = pickSize[i * 2]
      const h = pickSize[i * 2 + 1]
      const u = meta.leafU ?? 0.5
      const v = meta.leafV ?? 0.5
      const sweetSpot = (meta.leafKind === 'vein' ? 1.5 : 0) + (u >= 0.22 && u <= 0.68 && v >= 0.14 && v <= 0.65 ? 2.0 : 0)
      const leafPref = meta.leafIdx === 1 ? 1.6 : meta.leafIdx === 0 ? 0.6 : 0

      let anchorBonus = 0
      if (anchor) {
        const d = Math.hypot(px - anchor.pos.x, py - anchor.pos.y, pz - anchor.pos.z)
        if (d < 0.12 || d > 0.85) continue
        const upAlign = anchor.up.dot(upVec)
        if (upAlign < 0.35) continue
        anchorBonus = (meta.leafSide === anchor.leafSide ? 1.4 : 0) + upAlign * 1.5 + (2.4 - d * 2.2)
      }

      const score = sweetSpot + leafPref + h * 36 + Math.max(0, by) * 1.1 + anchorBonus
      cands.push({ i, px, py, pz, dx, dy, dz, up: upVec, len, h, leafIdx: meta.leafIdx, leafSide: meta.leafSide, score })
    }
    if (!cands.length) return null
    cands.sort((a, b) => b.score - a.score)
    const chosen = cands.find((c) => !hasLeafOccluder(c.i, c.px, c.py, c.pz, c.dx, c.dy, c.dz)) || cands[0]
    const dist = Math.max(0.32, Math.min(0.46, Math.max(chosen.len * 1.28, chosen.h * 8.5)))
    const dir = new THREE.Vector3(chosen.dx, chosen.dy, chosen.dz).normalize()
    const pos = new THREE.Vector3(chosen.px, chosen.py, chosen.pz)
    return {
      pos,
      dir,
      up: chosen.up,
      dist,
      len: chosen.len,
      leafIdx: chosen.leafIdx,
      leafSide: chosen.leafSide,
    }
  }

  const heroLeaf = pickBestLeafSpot(idIly)
  const heroLeaf2 =
    (heroLeaf && pickBestLeafSpot(idHindi, heroLeaf, heroLeaf.leafIdx)) ||
    (heroLeaf && pickBestLeafSpot(idHindi, null, heroLeaf.leafIdx)) ||
    pickBestLeafSpot(idHindi)

  return {
    attributes, pickPos, pickTan, pickNrm, pickSize, pickComp, pickPhrase,
    heroLeaf, heroLeaf2, idIly, idHindi,
    count: ctx.out.length, languages: langs.size, headBase,
  }
}
