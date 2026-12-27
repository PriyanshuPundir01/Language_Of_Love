import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import gsap from 'gsap'
import * as THREE from 'three'
import { STEM } from '../utils/petalCoordinates'

const DEG = Math.PI / 180
const FULL_FLOWER_CENTER = new THREE.Vector3(0, 3.6, 0)
const WORLD_UP = new THREE.Vector3(0, 1, 0)

function smootherstep(x) {
  const t = THREE.MathUtils.clamp(x, 0, 1)
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function slerpUnit(a, b, t, out) {
  const dot = THREE.MathUtils.clamp(a.dot(b), -1, 1)
  if (dot > 0.9995) {
    return out.copy(a).lerp(b, t).normalize()
  }
  if (dot < -0.9995) {
    const axis = new THREE.Vector3(0, 1, 0).cross(a)
    if (axis.lengthSq() < 1e-4) axis.set(1, 0, 0)
    axis.normalize()
    return out.copy(a).applyAxisAngle(axis, Math.PI * t)
  }
  const theta = Math.acos(dot)
  const sinT = Math.sin(theta)
  const wA = Math.sin((1 - t) * theta) / sinT
  const wB = Math.sin(t * theta) / sinT
  return out.set(a.x * wA + b.x * wB, a.y * wA + b.y * wB, a.z * wA + b.z * wB).normalize()
}

function toSpherical(offset) {
  const r = Math.max(0.4, offset.length())
  const el = Math.asin(THREE.MathUtils.clamp(offset.y / r, -0.98, 0.98))
  const az = Math.atan2(offset.x, offset.z)
  return { r, az, el }
}

export default function CameraController({ cam, uniforms, free, focusTarget, heroLeaf, heroLeaf2 }) {
  const { camera, size, gl } = useThree()
  const controls = useRef()
  const target = useRef(new THREE.Vector3(0, 1, 0))
  const curve = useMemo(() => new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const sphPos = useMemo(() => new THREE.Vector3(), [])
  const sphUp = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  const leafTmp = useMemo(() => ({
    pos: new THREE.Vector3(),
    dir: new THREE.Vector3(),
    up: new THREE.Vector3(),
    orbitDir: new THREE.Vector3(),
    curDir: new THREE.Vector3(),
  }), [])
  const focusTween = useRef(null)
  const drag = useRef({ down: false, explored: false, x: 0, y: 0, vTheta: 0, vPhi: 0, vZoom: 0, animating: false })
  const dragTmp = useMemo(() => ({
    off: new THREE.Vector3(),
    right: new THREE.Vector3(),
    fwd: new THREE.Vector3(),
  }), [])

  const view = useMemo(() => {
    if (!import.meta.env.DEV) return null
    const raw = new URLSearchParams(window.location.search).get('view')
    if (!raw) return null
    const parsed = raw.split(',').map(Number)
    return parsed.length === 4 && parsed.every(Number.isFinite) ? parsed : null
  }, [])

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    if (!free) {
      if (view) Object.assign(cam, { radius: view[0], az: view[1], el: view[2], ty: view[3], follow: 0 })
      curve.getPoint(uniforms.uGrow.value, tmp)
      tmp.y += 0.3 + 0.5 * uniforms.uBudScale.value
      const fixed = new THREE.Vector3(cam.tx ?? 0, cam.ty, cam.tz ?? 0)
      target.current.copy(fixed).lerp(tmp, cam.follow)
      const aspect = size.width / size.height
      const r = cam.radius / Math.min(1, aspect * 1.32)
      const az = cam.az * DEG, el = cam.el * DEG
      sphPos.set(
        target.current.x + r * Math.cos(el) * Math.sin(az),
        Math.max(0.25, target.current.y + r * Math.sin(el)),
        target.current.z + r * Math.cos(el) * Math.cos(az)
      )
      sphUp.set(0, 1, 0)
      if (heroLeaf && cam.leafMix > 0.0001) {
        const m = smootherstep(cam.leafMix)
        const langT = heroLeaf2 ? smootherstep(cam.leafLangMix ?? 0) : 0
        leafTmp.pos.copy(heroLeaf.pos)
        leafTmp.dir.copy(heroLeaf.dir)
        leafTmp.up.copy(heroLeaf.up)
        let leafDist = heroLeaf.dist ?? 0.4
        let leafLen = heroLeaf.len ?? 0.22
        if (heroLeaf2 && langT > 0.0001) {
          leafTmp.pos.lerp(heroLeaf2.pos, langT)
          slerpUnit(heroLeaf.dir, heroLeaf2.dir, langT, leafTmp.dir)
          slerpUnit(heroLeaf.up, heroLeaf2.up, langT, leafTmp.up)
          leafDist = THREE.MathUtils.lerp(leafDist, heroLeaf2.dist ?? leafDist, langT)
          leafLen = THREE.MathUtils.lerp(leafLen, heroLeaf2.len ?? leafLen, langT)
        }
        const minWidthDist = (leafLen * 1.22) / (2 * 0.3443 * Math.max(0.3, aspect))
        const effDist = Math.max(leafDist, minWidthDist)
        leafTmp.orbitDir.copy(sphPos).sub(target.current)
        const orbitDist = Math.max(0.25, leafTmp.orbitDir.length())
        leafTmp.orbitDir.divideScalar(orbitDist)
        slerpUnit(leafTmp.orbitDir, leafTmp.dir, m, leafTmp.curDir)
        target.current.lerp(leafTmp.pos, m)
        const curDist = THREE.MathUtils.lerp(orbitDist, effDist, m)
        sphPos.copy(target.current).addScaledVector(leafTmp.curDir, curDist)
        slerpUnit(WORLD_UP, leafTmp.up, m, sphUp)
      }
      camera.position.copy(sphPos)
      camera.up.copy(sphUp)
      camera.lookAt(target.current)
      return
    }

    const d = drag.current
    if (focusTarget && !d.animating && controls.current) {
      const ctrl = controls.current
      const { off, right, fwd } = dragTmp

      if (d.explored) {
        const k = 1 - Math.exp(-3.6 * step)
        ctrl.target.lerp(FULL_FLOWER_CENTER, k)
        camera.up.lerp(WORLD_UP, k).normalize()
      }

      if (Math.abs(d.vTheta) > 1e-5 || Math.abs(d.vPhi) > 1e-5 || Math.abs(d.vZoom) > 1e-5 || d.explored) {
        off.copy(camera.position).sub(ctrl.target)

        if (Math.abs(d.vTheta) > 1e-5) {
          off.applyAxisAngle(camera.up, d.vTheta)
        }
        if (Math.abs(d.vPhi) > 1e-5) {
          fwd.copy(off).negate().normalize()
          right.crossVectors(fwd, camera.up).normalize()
          off.applyAxisAngle(right, d.vPhi)
          camera.up.applyAxisAngle(right, d.vPhi).normalize()
        }
        if (Math.abs(d.vZoom) > 1e-5) {
          const len = THREE.MathUtils.clamp(off.length() * (1 + d.vZoom), 0.65, 22)
          off.setLength(len)
        }

        camera.position.copy(ctrl.target).add(off)
        if (camera.position.y < 0.25) camera.position.y = 0.25
        camera.lookAt(ctrl.target)

        const damp = Math.exp(-7.5 * step)
        d.vTheta *= damp
        d.vPhi *= damp
        d.vZoom *= damp
      }

      const focusDist = camera.position.distanceTo(tmp.set(...focusTarget.pos))
      const targetZone = d.explored ? Math.max(0, 1 - THREE.MathUtils.smoothstep(focusDist, 2.2, 4.2)) : 1
      uniforms.uZoneMix.value += (targetZone - uniforms.uZoneMix.value) * (1 - Math.exp(-6 * step))
    }
  })

  useEffect(() => {
    if (free && controls.current) {
      controls.current.target.copy(target.current)
      controls.current.update()
    }
  }, [free])

  useEffect(() => {
    if (!free || !controls.current) return
    focusTween.current?.kill()
    const ctrl = controls.current
    const d = drag.current
    d.vTheta = d.vPhi = d.vZoom = 0
    d.down = false
    d.explored = false

    if (!focusTarget) {
      d.animating = false
      uniforms.uZoneMix.value = 1
      const upState = { x: camera.up.x, y: camera.up.y, z: camera.up.z }
      const tl = gsap.to(upState, {
        x: 0, y: 1, z: 0, duration: 0.65, ease: 'power2.out',
        onUpdate: () => {
          camera.up.set(upState.x, upState.y, upState.z).normalize()
          ctrl.update()
        },
        onComplete: () => {
          camera.up.set(0, 1, 0)
          ctrl.autoRotate = true
          ctrl.update()
        },
      })
      focusTween.current = tl
      return () => tl.kill()
    }

    ctrl.autoRotate = false
    d.animating = true
    uniforms.uZoneMix.value = 1
    const startTgt = ctrl.target.clone()
    const startOff = camera.position.clone().sub(startTgt)
    const startSph = toSpherical(startOff)
    const startUp = camera.up.clone().normalize()

    const endTgt = new THREE.Vector3(...focusTarget.pos)
    const endOff = new THREE.Vector3(...focusTarget.camPos).sub(endTgt)
    const endSph = toSpherical(endOff)
    const endUp = new THREE.Vector3(...focusTarget.up).normalize()

    let tl
    if (focusTarget.direct) {

      const v0 = camera.position.clone().sub(FULL_FLOWER_CENTER)
      const v1 = new THREE.Vector3(...focusTarget.camPos).sub(FULL_FLOWER_CENTER)
      const r0 = Math.max(0.5, v0.length())
      const r1 = Math.max(0.5, v1.length())
      const d0 = v0.clone().divideScalar(r0)
      const d1 = v1.clone().divideScalar(r1)
      const angle = d0.angleTo(d1)
      const arcBoost = Math.min(2.6, 0.6 + 1.9 * (angle / Math.PI))
      const dirCur = new THREE.Vector3()
      const upCur = new THREE.Vector3()
      const tgtCur = new THREE.Vector3()
      const prog = { t: 0 }

      tl = gsap.to(prog, {
        t: 1,
        duration: 0.72 + 0.35 * (angle / Math.PI),
        ease: 'power2.inOut',
        onUpdate: () => {
          const p = prog.t
          slerpUnit(d0, d1, p, dirCur)
          slerpUnit(startUp, endUp, THREE.MathUtils.smoothstep(p, 0.1, 0.9), upCur)
          const r = THREE.MathUtils.lerp(r0, r1, p) + Math.sin(Math.PI * p) * arcBoost
          camera.position.copy(FULL_FLOWER_CENTER).addScaledVector(dirCur, r)
          if (camera.position.y < 0.35) camera.position.y = 0.35
          tgtCur.copy(startTgt).lerp(endTgt, THREE.MathUtils.smoothstep(p, 0.05, 0.95))
          ctrl.target.copy(tgtCur)
          camera.up.copy(upCur)
          camera.lookAt(ctrl.target)
        },
        onComplete: () => {
          d.animating = false
        },
      })
    } else {
      const deltaAz = ((endSph.az - startSph.az) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI
      const sign = deltaAz >= 0 ? 1 : -1
      const turns = focusTarget.rapid ? 1 : 2
      const finalAz = startSph.az + sign * turns * Math.PI * 2 + deltaAz

      const outDur = focusTarget.rapid ? 0.42 : 0.68
      const orbitDur = focusTarget.rapid ? 0.62 : 1.75
      const inDur = focusTarget.rapid ? 0.58 : 0.95
      const totalDur = outDur + orbitDur + inDur
      const fullR = focusTarget.rapid ? 10.6 : 11.8

      const state = {
        r: startSph.r,
        az: startSph.az,
        el: startSph.el,
        tx: startTgt.x,
        ty: startTgt.y,
        tz: startTgt.z,
        upPhase: 0,
      }
      const upCur = new THREE.Vector3()

      const sync = () => {
        const cosEl = Math.cos(state.el)
        camera.position.set(
          state.tx + state.r * cosEl * Math.sin(state.az),
          Math.max(0.35, state.ty + state.r * Math.sin(state.el)),
          state.tz + state.r * cosEl * Math.cos(state.az)
        )
        if (state.upPhase <= 0.5) {
          slerpUnit(startUp, WORLD_UP, state.upPhase * 2, upCur)
        } else {
          slerpUnit(WORLD_UP, endUp, (state.upPhase - 0.5) * 2, upCur)
        }
        ctrl.target.set(state.tx, state.ty, state.tz)
        camera.up.copy(upCur)
        camera.lookAt(ctrl.target)
      }

      tl = gsap.timeline({
        onUpdate: sync,
        onComplete: () => {
          d.animating = false
        },
      })
      tl.to(state, {
        r: fullR,
        el: 20 * DEG,
        tx: FULL_FLOWER_CENTER.x,
        ty: FULL_FLOWER_CENTER.y,
        tz: FULL_FLOWER_CENTER.z,
        upPhase: 0.5,
        duration: outDur,
        ease: 'power2.inOut',
      }, 0)
      tl.to(state, {
        az: finalAz,
        duration: totalDur,
        ease: 'sine.inOut',
      }, 0)
      tl.to(state, {
        r: fullR - 0.6,
        el: 23 * DEG,
        duration: orbitDur,
        ease: 'sine.inOut',
      }, outDur)
      tl.to(state, {
        r: endSph.r,
        el: endSph.el,
        tx: endTgt.x,
        ty: endTgt.y,
        tz: endTgt.z,
        upPhase: 1,
        duration: inDur,
        ease: 'power3.out',
      }, outDur + orbitDur)
    }

    focusTween.current = tl

    const dom = gl.domElement
    dom.style.cursor = 'grab'

    const onDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      if (d.animating) {
        tl.kill()
        d.animating = false
      }
      d.down = true
      d.x = e.clientX
      d.y = e.clientY
      dom.style.cursor = 'grabbing'
      dom.setPointerCapture?.(e.pointerId)
    }
    const onMove = (e) => {
      if (!d.down) return
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      if (Math.abs(dx) + Math.abs(dy) > 1.5) d.explored = true
      d.x = e.clientX
      d.y = e.clientY
      d.vTheta -= dx * 0.0042
      d.vPhi -= dy * 0.0042
    }
    const onUp = (e) => {
      if (!d.down) return
      d.down = false
      dom.style.cursor = 'grab'
      dom.releasePointerCapture?.(e.pointerId)
    }
    const onWheel = (e) => {
      e.preventDefault()
      if (e.deltaY > 0) d.explored = true
      d.vZoom += e.deltaY * 0.0007
    }

    dom.addEventListener('pointerdown', onDown)
    dom.addEventListener('pointermove', onMove)
    dom.addEventListener('pointerup', onUp)
    dom.addEventListener('pointercancel', onUp)
    dom.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      tl.kill()
      d.animating = false
      dom.style.cursor = ''
      dom.removeEventListener('pointerdown', onDown)
      dom.removeEventListener('pointermove', onMove)
      dom.removeEventListener('pointerup', onUp)
      dom.removeEventListener('pointercancel', onUp)
      dom.removeEventListener('wheel', onWheel)
    }
  }, [free, focusTarget, camera, gl, uniforms])

  return (
    <OrbitControls
      ref={controls}
      enabled={free && !focusTarget}
      enableDamping
      dampingFactor={0.06}
      autoRotate={free && !focusTarget}
      autoRotateSpeed={0.35}
      minDistance={0.55}
      maxDistance={30}
      maxPolarAngle={Math.PI / 2 - 0.04}
      enablePan={false}
    />
  )
}
