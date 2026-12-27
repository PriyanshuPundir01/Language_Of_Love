import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import gsap from 'gsap'
import * as THREE from 'three'
import TypographyFlower from './TypographyFlower'
import CameraController from './CameraController'
import { STEM } from '../utils/petalCoordinates'

const DURATION = 40

function createGrowthTimeline(u, cam, { flower, onComplete, onUpdate } = {}) {
  const idIly = flower?.idIly ?? 0
  const idHindi = flower?.idHindi ?? 1
  const heroLeaf = flower?.heroLeaf
  const heroLeaf2 = flower?.heroLeaf2

  const set = {
    uGrow: 0.06, uAssemble: 0, uBudScale: 0.16, uBloom: 0, uLeaf: 0, uLeafOpen: 0, uSway: 0, uDust: 0,
    uHighlightId: idIly, uHighlightMix: 0,
  }
  for (const [k, v] of Object.entries(set)) u[k].value = v
  Object.assign(cam, { radius: 2.35, az: 24, el: 10, follow: 1, tx: 0, ty: 1.0, tz: 0, leafMix: 0, leafLangMix: 0 })

  const syncLeafSpotlight = () => {
    if (cam.leafMix <= 0.0001) return
    const showHindi = Boolean(heroLeaf2) && cam.leafLangMix >= 0.5
    u.uHighlightId.value = showHindi ? idHindi : idIly
    const spot = showHindi ? heroLeaf2 : heroLeaf
    if (spot) u.uFocusPos.value.copy(spot.pos)
  }

  const handleUpdate = () => {
    syncLeafSpotlight()
    onUpdate?.()
  }

  const tl = gsap.timeline({ defaults: { lazy: false }, onComplete, onUpdate: handleUpdate })
  tl.to(u.uDust, { value: 1, duration: 6.5, ease: 'sine.out' }, 0)
    .to(u.uAssemble, { value: 1, duration: 29.6, ease: 'power1.inOut' }, 0.4)
    .to(u.uBudScale, { value: 1, duration: 16.1, ease: 'sine.inOut' }, 0.4)
    .to(u.uGrow, { value: 1, duration: 17.0, ease: 'sine.inOut' }, 0.8)
    .to(u.uLeaf, { value: 1, duration: 10.0, ease: 'sine.inOut' }, 5.2)
    .to(u.uLeafOpen, { value: 1, duration: 8.4, ease: 'sine.inOut' }, 7.8)
    .to(u.uBloom, { value: 1, duration: 19.0, ease: 'sine.inOut' }, 9.5)
    .to(u.uSway, { value: 1, duration: 7.0, ease: 'sine.inOut' }, 29.5)

    .to(u.uHighlightMix, { value: 1, duration: 1.0, ease: 'sine.inOut' }, 18.7)
    .to(u.uHighlightMix, { value: 0, duration: 0.35, ease: 'sine.inOut' }, 20.75)
    .to(cam, { leafLangMix: 1, duration: 0.85, ease: 'sine.inOut' }, 20.8)
    .to(u.uHighlightMix, { value: 1, duration: 0.45, ease: 'sine.inOut' }, 21.25)
    .to(u.uHighlightMix, { value: 0, duration: 1.0, ease: 'sine.inOut' }, 22.65)

    .to(cam, { az: 210, duration: 40, ease: 'sine.inOut' }, 0)
    .to(cam, { radius: 8.2, el: 26, follow: 0.65, ty: 4.4, duration: 17.8, ease: 'sine.inOut' }, 0)

    .to(cam, { leafMix: 1, duration: 2.0, ease: 'sine.inOut' }, 17.8)
    .to(cam, { leafMix: 0, duration: 2.2, ease: 'sine.inOut' }, 22.65)
    .to(cam, { radius: 9.1, el: 18, follow: 0.35, ty: 3.9, duration: 13.0, ease: 'sine.inOut' }, 17.8)
    .to(cam, { radius: 10.55, el: 4.5, follow: 0, ty: 3.23, duration: 9.2, ease: 'sine.inOut' }, 30.8)
  return tl
}

function ParticleSystem({ uniforms, count = 700 }) {
  const [geometry, material] = useMemo(() => {
    const pos = new Float32Array(count * 3), seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = 2 + Math.pow(Math.random(), 0.7) * 16
      pos.set([Math.cos(a) * r, Math.random() * 13, Math.sin(a) * r], i * 3)
      seed[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1))
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uDust: uniforms.uDust, uPx: { value: Math.min(window.devicePixelRatio, 2) } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float seed; uniform float uTime, uDust, uPx; varying float vA; varying float vS;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * (0.05 + seed * 0.08), 13.0);
          p.x += sin(uTime * 0.21 + seed * 40.0) * 0.35;
          p.z += cos(uTime * 0.17 + seed * 23.0) * 0.35;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.2 + seed * 2.4) * uPx * (9.0 / -mv.z);
          vA = uDust * (0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (0.7 + seed) + seed * 60.0), 2.0)) * smoothstep(0.0, 1.0, p.y);
          vS = seed;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying float vA; varying float vS;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vA * 0.5;
          vec3 c = mix(vec3(1.0, 0.72, 0.82), vec3(1.0, 0.86, 0.62), vS);
          gl_FragColor = vec4(c * a, 1.0);
        }`,
    })
    return [g, m]
  }, [count, uniforms])
  return <points geometry={geometry} material={material} frustumCulled={false} />
}

function useNoiseTexture() {
  return useMemo(() => {
    const s = 128, c = document.createElement('canvas')
    c.width = c.height = s
    const g = c.getContext('2d'), img = g.createImageData(s, s)
    for (let i = 0; i < s * s; i++) {
      const v = 110 + Math.random() * 40
      img.data.set([v, v, v, 255], i * 4)
    }
    g.putImageData(img, 0, 0)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(6, 6)
    return t
  }, [])
}

function useShadowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grd.addColorStop(0, 'rgba(0,0,0,0.85)')
    grd.addColorStop(0.35, 'rgba(0,0,0,0.45)')
    grd.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
}

function ReflectiveFloor() {
  const noise = useNoiseTexture()
  const shadow = useShadowTexture()
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0}>
        <planeGeometry args={[400, 400]} />
        <MeshReflectorMaterial
          resolution={256}
          blur={[0, 0]}
          mixBlur={0}
          mixStrength={62}
          mixContrast={1.05}
          mirror={0.97}
          depthScale={0.35}
          minDepthThreshold={0.35}
          maxDepthThreshold={1.6}
          distortion={0.06}
          distortionMap={noise}
          color="#1a1418"
          metalness={0}
          roughness={0.75}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0]} renderOrder={0}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0.05, 0.003, 0.1]} renderOrder={0}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial map={shadow} transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Lighting() {

  return (
    <>
      <ambientLight intensity={1} color="#ffe6ee" />
      <pointLight position={[3, 8, 5]} intensity={40} distance={30} color="#ffb3c8" />
      <spotLight position={[-6, 10, -4]} angle={0.5} penumbra={1} intensity={60} color="#ffe2b8" />
    </>
  )
}

export default function Experience({
  atlas,
  flower,
  playId,
  autoLoop,
  focusTarget,
  onTimelineUpdate,
  onHoverPhrase,
  onAutoReplay,
}) {
  const [free, setFree] = useState(false)
  const { gl, camera } = useThree()
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const lastPick = useRef(0)
  const tlRef = useRef(null)
  const breeze = useRef({ tx: 0, ty: 0 })

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 }, uGrow: { value: 0 }, uAssemble: { value: 0 }, uBudScale: { value: 0.16 },
      uBloom: { value: 0 }, uLeaf: { value: 0 }, uLeafOpen: { value: 0 }, uSway: { value: 0 }, uDust: { value: 0 },
      uBreezeX: { value: 0 }, uBreezeY: { value: 0 },
      uB0: { value: STEM.P0 }, uB1: { value: STEM.P1 }, uB2: { value: STEM.P2 }, uB3: { value: STEM.P3 },
      uHeadBase: { value: flower.headBase },
      uFocusPos: { value: flower.heroLeaf ? flower.heroLeaf.pos.clone() : flower.headBase.clone() },
      uHighlightId: { value: -1 }, uHighlightMix: { value: 0 }, uZoneMix: { value: 1 },
    }),
    [flower]
  )
  const cam = useMemo(() => ({}), [])

  useLayoutEffect(() => {
    setFree(false)
    let tl
    const emit = () => {
      if (!tl || !onTimelineUpdate) return
      const t = tl.time()
      onTimelineUpdate({ time: t, progress: t / DURATION, assemble: uniforms.uAssemble.value, done: t >= DURATION - 0.05 })
    }
    tl = createGrowthTimeline(uniforms, cam, {
      flower,
      onUpdate: emit,
      onComplete: () => {
        setFree(true)
        emit()
      },
    })
    tlRef.current = tl

    if (import.meta.env.DEV) {
      const q = new URLSearchParams(window.location.search)
      const seek = Number(q.get('seek'))
      if (Number.isFinite(seek) && seek > 0 && seek <= DURATION && playId === 0) {
        tl.seek(seek)
        emit()
        if (q.has('pause')) tl.pause()
      }
    }
    return () => {
      tlRef.current = null
      tl.kill()
    }
  }, [uniforms, cam, playId, onTimelineUpdate])

  useEffect(() => {
    if (!focusTarget || free || !tlRef.current) return
    tlRef.current.progress(1)
    setFree(true)
  }, [focusTarget, free])

  useEffect(() => {
    gsap.killTweensOf(uniforms.uHighlightMix)
    gsap.killTweensOf(uniforms.uFocusPos.value)
    if (focusTarget) {
      if (focusTarget.direct) {
        uniforms.uHighlightId.value = focusTarget.phraseId
        gsap.to(uniforms.uFocusPos.value, {
          x: focusTarget.pos[0], y: focusTarget.pos[1], z: focusTarget.pos[2],
          duration: 0.55, ease: 'power2.inOut',
        })
        const tw = gsap.to(uniforms.uHighlightMix, { value: 1, duration: 0.35, ease: 'power2.out' })
        return () => tw.kill()
      }
      uniforms.uFocusPos.value.set(...focusTarget.pos)
      const inDelay = focusTarget.rapid ? 0.85 : 2.15
      const inDur = focusTarget.rapid ? 0.55 : 0.85
      if (uniforms.uHighlightMix.value > 0.02 && uniforms.uHighlightId.value !== focusTarget.phraseId) {
        const tl = gsap.timeline()
        tl.to(uniforms.uHighlightMix, {
          value: 0,
          duration: 0.35,
          ease: 'power2.in',
          onComplete: () => {
            uniforms.uHighlightId.value = focusTarget.phraseId
          },
        }).to(uniforms.uHighlightMix, {
          value: 1,
          duration: inDur,
          delay: Math.max(0.2, inDelay - 0.35),
          ease: 'power2.out',
        })
        return () => tl.kill()
      }
      uniforms.uHighlightId.value = focusTarget.phraseId
      const tw = gsap.to(uniforms.uHighlightMix, { value: 1, duration: inDur, delay: inDelay, ease: 'power2.out' })
      return () => tw.kill()
    } else if (free) {
      uniforms.uZoneMix.value = 1
      const tw = gsap.to(uniforms.uHighlightMix, {
        value: 0,
        duration: 0.5,
        ease: 'power2.inOut',
        onComplete: () => {
          uniforms.uHighlightId.value = -1
        },
      })
      return () => tw.kill()
    }
  }, [focusTarget, free, uniforms])

  useEffect(() => {
    if (!free || !autoLoop || !onAutoReplay) return
    const timer = setTimeout(() => onAutoReplay(), 3600)
    return () => clearTimeout(timer)
  }, [free, autoLoop, onAutoReplay])

  useEffect(() => {
    const el = gl.domElement
    const onMove = (e) => {
      const rect = el.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1
      breeze.current.tx = nx * 0.045
      breeze.current.ty = ny * 0.03

      if (!onHoverPhrase) return
      if (uniforms.uBloom.value < 0.8 || uniforms.uAssemble.value < 0.9) {
        onHoverPhrase(null)
        return
      }
      const now = performance.now()
      if (now - lastPick.current < 55) return
      lastPick.current = now

      ndc.set(nx, ny)
      raycaster.setFromCamera(ndc, camera)

      const { origin, direction } = raycaster.ray
      const ox = origin.x, oy = origin.y, oz = origin.z
      const dx = direction.x, dy = direction.y, dz = direction.z
      const pos = flower.pickPos
      const ids = flower.pickPhrase
      const count = flower.count

      let bestIdx = -1
      let bestT = Infinity
      for (let i = 0; i < count; i++) {
        const j = i * 3
        const vx = pos[j] - ox
        const vy = pos[j + 1] - oy
        const vz = pos[j + 2] - oz
        const t = vx * dx + vy * dy + vz * dz
        if (t <= 0.25 || t >= bestT) continue
        const perpSq = vx * vx + vy * vy + vz * vz - t * t
        const cone = 0.016 * t
        const maxSq = Math.min(0.055, cone * cone)
        if (perpSq < maxSq) {
          bestT = t
          bestIdx = i
        }
      }

      if (bestIdx >= 0) {
        const ph = atlas.entries[ids[bestIdx]]
        if (ph) onHoverPhrase({ lang: ph.lang, text: ph.text, x: e.clientX, y: e.clientY })
      } else {
        onHoverPhrase(null)
      }
    }
    const onLeave = () => {
      breeze.current.tx = 0
      breeze.current.ty = 0
      onHoverPhrase?.(null)
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [gl, camera, raycaster, ndc, flower, atlas, uniforms, onHoverPhrase])

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05)
    uniforms.uTime.value += step
    const k = Math.min(1, step * 4.5)
    uniforms.uBreezeX.value += (breeze.current.tx - uniforms.uBreezeX.value) * k
    uniforms.uBreezeY.value += (breeze.current.ty - uniforms.uBreezeY.value) * k
  })

  return (
    <>
      <color attach="background" args={['#070306']} />
      <fogExp2 attach="fog" args={['#070306', 0.03]} />
      <Lighting />
      <TypographyFlower atlas={atlas} flower={flower} uniforms={uniforms} />
      <ParticleSystem uniforms={uniforms} />
      <ReflectiveFloor />
      <CameraController
        cam={cam}
        uniforms={uniforms}
        free={free}
        focusTarget={focusTarget}
        heroLeaf={flower.heroLeaf}
        heroLeaf2={flower.heroLeaf2}
      />
      <EffectComposer multisampling={2}>
        <Bloom mipmapBlur luminanceThreshold={0.92} luminanceSmoothing={0.18} intensity={0.18} radius={0.45} />
        <Vignette eskil={false} offset={0.3} darkness={0.6} />
      </EffectComposer>
    </>
  )
}
