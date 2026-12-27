import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import languages from './data/languageData.json'
import { loadFonts, buildAtlas } from './utils/textAtlas'
import { buildFlower, THEMES } from './utils/petalCoordinates'
import { AmbientAudio } from './utils/ambientAudio'
import Experience from './components/Experience'
import OverlayHUD from './components/OverlayHUD'

const DEFAULT_QUOTE = 'Love has no language,\nyet every language knows how to express it.'

function sanitizeText(val, maxLen, allowNewline = false) {
  if (typeof val !== 'string') return ''
  const ctrl = allowNewline ? /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F<>]/g : /[\u0000-\u001F\u007F<>]/g
  return val.replace(ctrl, '').trim().slice(0, maxLen)
}

function readUrlState() {
  const q = new URLSearchParams(window.location.search)
  const t = q.get('theme')
  return {
    to: sanitizeText(q.get('to'), 48, false),
    quote: sanitizeText(q.get('quote'), 180, true) || DEFAULT_QUOTE,
    theme: t && THEMES[t] ? t : 'rose',
    loop: q.get('loop') === '1',
  }
}

function countOccluders(flower, cand, maxOcc = Infinity) {
  const pos = flower.pickPos
  let occ = 0
  for (let k = 0; k < flower.count; k++) {
    if (k === cand.i) continue
    const m = k * 3
    const vx = pos[m] - cand.px, vy = pos[m + 1] - cand.py, vz = pos[m + 2] - cand.pz
    const along = vx * cand.dx + vy * cand.dy + vz * cand.dz
    if (along <= 0.07 || along >= 2.8) continue
    const perpSq = vx * vx + vy * vy + vz * vz - along * along
    const rad = 0.14 + along * 0.07
    if (perpSq < rad * rad) {
      occ++
      if (occ >= maxOcc) return occ
    }
  }
  return occ
}

function buildLanguageTour(flower, entry) {
  const pos = flower.pickPos
  const tan = flower.pickTan
  const nrm = flower.pickNrm
  const size = flower.pickSize
  const comp = flower.pickComp
  const ids = flower.pickPhrase
  const hx = flower.headBase.x, hy = flower.headBase.y, hz = flower.headBase.z

  const cands = []
  for (let i = 0; i < flower.count; i++) {
    if (ids[i] !== entry.id) continue
    const c = comp[i]
    if (c !== 3 && c !== 1) continue
    const j = i * 3
    const px = pos[j], py = pos[j + 1], pz = pos[j + 2]
    const tx = tan[j], ty = tan[j + 1], tz = tan[j + 2]
    const nx = nrm[j], ny = nrm[j + 1], nz = nrm[j + 2]

    const bx = ny * tz - nz * ty
    const by = nz * tx - nx * tz
    const bz = nx * ty - ny * tx
    const ox = px - hx, oy = py - hy, oz = pz - hz
    const outDot = ox * nx + oy * ny + oz * nz
    const face = c === 1 ? (ny >= 0 ? 1 : -1) : (outDot >= 0 ? 1 : -1)
    if (by < 0.05 && Math.abs(ny * face) < 0.4) continue

    const h = size[i * 2 + 1]
    const radialDist = Math.hypot(ox, oz)
    const score =
      (c === 3 ? radialDist * 2.2 : 1.6) +
      (face === 1 ? 0.5 : 0) +
      Math.max(0, by) * 1.6 +
      (1 - Math.abs(ty)) * 0.7 +
      h * 15
    const bLen = Math.hypot(bx, by, bz) || 1
    cands.push({
      i, px, py, pz,
      dx: nx * face, dy: ny * face, dz: nz * face,
      up: [bx / bLen, by / bLen, bz / bLen],
      len: size[i * 2], h, score,
    })
  }
  if (!cands.length) return []

  cands.sort((a, b) => b.score - a.score)

  const farEnough = (cand, list, minD = 0.55) => {
    const minD2 = minD * minD
    for (const s of list) {
      const dx = cand.px - s.px, dy = cand.py - s.py, dz = cand.pz - s.pz
      if (dx * dx + dy * dy + dz * dz < minD2) return false
    }
    return true
  }

  const accepted = []
  const backup = []
  for (const cand of cands) {
    if (!farEnough(cand, accepted, 0.55)) continue
    const occ = countOccluders(flower, cand, 4)
    if (occ === 0) {
      accepted.push(cand)
      if (accepted.length >= 40) break
    } else {
      backup.push({ cand, occ })
    }
  }

  if (accepted.length < 18 && backup.length) {
    backup.sort((a, b) => a.occ - b.occ || b.cand.score - a.cand.score)
    for (const { cand } of backup) {
      if (!farEnough(cand, accepted, 0.55)) continue
      accepted.push(cand)
      if (accepted.length >= 24) break
    }
  }

  if (!accepted.length) accepted.push(cands[0])

  const tour = [accepted[0]]
  const remaining = accepted.slice(1)
  while (remaining.length) {
    const prev = tour[tour.length - 1]
    let bestIdx = 0
    let bestD2 = Infinity
    for (let k = 0; k < remaining.length; k++) {
      const cur = remaining[k]
      const dx = cur.px - prev.px, dy = cur.py - prev.py, dz = cur.pz - prev.pz
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 < bestD2) { bestD2 = d2; bestIdx = k }
    }
    tour.push(remaining.splice(bestIdx, 1)[0])
  }
  return tour
}

function makeFocusPayload(entry, chosen, spotNum, spotTotal, opts) {
  const dist = Math.max(0.68, Math.min(1.38, Math.max(chosen.len * 1.25, chosen.h * 9.5)))
  return {
    id: Date.now(),
    entry,
    phraseId: entry.id,
    lang: entry.lang,
    text: entry.text,
    spotNum,
    spotTotal,
    ...opts,
    pos: [chosen.px, chosen.py, chosen.pz],
    up: chosen.up,
    camPos: [
      chosen.px + chosen.dx * dist,
      Math.max(0.4, chosen.py + chosen.dy * dist),
      chosen.pz + chosen.dz * dist,
    ],
  }
}

export default function App() {
  const initial = useMemo(readUrlState, [])
  const [atlas, setAtlas] = useState(null)
  const [theme, setTheme] = useState(initial.theme)
  const [autoLoop, setAutoLoop] = useState(initial.loop)
  const [playId, setPlayId] = useState(0)
  const [soundOn, setSoundOn] = useState(false)
  const [dedication, setDedication] = useState({ to: initial.to, quote: initial.quote })
  const [hoverPhrase, setHoverPhrase] = useState(null)
  const [focusTarget, setFocusTarget] = useState(null)
  const hudRef = useRef(null)
  const audioRef = useRef(null)
  const switchStreakRef = useRef({ count: 0, lastAt: 0 })
  const spotTourRef = useRef({ entryId: null, spots: [], index: 0 })

  useEffect(() => {
    audioRef.current = new AmbientAudio()
    loadFonts().then((stacks) => {
      setAtlas(buildAtlas(languages, stacks))
    })
    const onKey = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'r' || e.key === 'R') {
        switchStreakRef.current.count = 0
        setFocusTarget(null)
        setPlayId((n) => n + 1)
      }
      if (e.key === 'Escape') {
        switchStreakRef.current.count = 0
        setFocusTarget(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      audioRef.current?.dispose()
    }
  }, [])

  const flower = useMemo(() => {
    if (!atlas) return null
    const small = Math.min(window.innerWidth, window.innerHeight) < 700
    const t0 = performance.now()
    const f = buildFlower(atlas.entries, { density: small ? 0.65 : 1, theme })
    if (import.meta.env.DEV) {
      console.info(`[flower:${theme}] ${f.count} sentences · ${f.languages} languages · ${(performance.now() - t0) | 0} ms`)
    }
    return f
  }, [atlas, theme])

  const handleTimelineUpdate = useCallback((state) => {
    hudRef.current?.update(state)
  }, [])

  const handleReplay = useCallback(() => {
    switchStreakRef.current.count = 0
    spotTourRef.current = { entryId: null, spots: [], index: 0 }
    setFocusTarget(null)
    setPlayId((n) => n + 1)
  }, [])

  const handleToggleSound = useCallback(async () => {
    if (!audioRef.current) return
    const next = await audioRef.current.toggle()
    setSoundOn(next)
  }, [])

  const syncUrl = useCallback((nextDedication, nextTheme, nextLoop) => {
    const params = new URLSearchParams(window.location.search)
    if (nextDedication.to) params.set('to', nextDedication.to)
    else params.delete('to')
    if (nextDedication.quote !== DEFAULT_QUOTE) params.set('quote', nextDedication.quote)
    else params.delete('quote')
    if (nextTheme !== 'rose') params.set('theme', nextTheme)
    else params.delete('theme')
    if (nextLoop) params.set('loop', '1')
    else params.delete('loop')
    const qs = params.toString()
    window.history.replaceState({}, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname)
  }, [])

  const handleApplyDedication = useCallback((next) => {
    const clean = {
      to: sanitizeText(next.to, 48, false),
      quote: sanitizeText(next.quote, 180, true) || DEFAULT_QUOTE,
    }
    setDedication(clean)
    syncUrl(clean, theme, autoLoop)
  }, [theme, autoLoop, syncUrl])

  const handleSelectTheme = useCallback((nextTheme) => {
    setTheme(nextTheme)
    syncUrl(dedication, nextTheme, autoLoop)
  }, [dedication, autoLoop, syncUrl])

  const handleToggleLoop = useCallback(() => {
    setAutoLoop((prev) => {
      const next = !prev
      syncUrl(dedication, theme, next)
      return next
    })
  }, [dedication, theme, syncUrl])

  const handleFocusLanguage = useCallback((entry) => {
    if (!flower) return
    const spots = buildLanguageTour(flower, entry)
    if (!spots.length) return
    spotTourRef.current = { entryId: entry.id, spots, index: 0 }

    const now = performance.now()
    if (now - switchStreakRef.current.lastAt > 20000) {
      switchStreakRef.current.count = 0
    }
    switchStreakRef.current.count += 1
    switchStreakRef.current.lastAt = now
    const rapid = switchStreakRef.current.count >= 3

    setFocusTarget(makeFocusPayload(entry, spots[0], 1, spots.length, { rapid }))
  }, [flower])

  const handleNextSpot = useCallback(() => {
    if (!flower || !focusTarget?.entry) return
    const entry = focusTarget.entry
    let tour = spotTourRef.current
    if (tour.entryId !== entry.id || !tour.spots.length) {
      const spots = buildLanguageTour(flower, entry)
      if (!spots.length) return
      tour = { entryId: entry.id, spots, index: 0 }
      spotTourRef.current = tour
    }
    const nextIdx = (tour.index + 1) % tour.spots.length
    tour.index = nextIdx
    setFocusTarget(makeFocusPayload(entry, tour.spots[nextIdx], nextIdx + 1, tour.spots.length, { direct: true }))
  }, [flower, focusTarget])

  const handleClearFocus = useCallback(() => {
    switchStreakRef.current.count = 0
    spotTourRef.current = { entryId: null, spots: [], index: 0 }
    setFocusTarget(null)
  }, [])

  return (
    <>
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}
      >
        {atlas && flower && (
          <Experience
            key={playId}
            atlas={atlas}
            flower={flower}
            playId={playId}
            autoLoop={autoLoop}
            focusTarget={focusTarget}
            onTimelineUpdate={handleTimelineUpdate}
            onHoverPhrase={setHoverPhrase}
            onAutoReplay={handleReplay}
          />
        )}
      </Canvas>
      {atlas && flower && (
        <OverlayHUD
          ref={hudRef}
          entries={atlas.entries}
          totalCount={flower.count}
          languageCount={flower.languages}
          theme={theme}
          autoLoop={autoLoop}
          soundOn={soundOn}
          dedication={dedication}
          hoverPhrase={hoverPhrase}
          focusTarget={focusTarget}
          onReplay={handleReplay}
          onToggleSound={handleToggleSound}
          onToggleLoop={handleToggleLoop}
          onSelectTheme={handleSelectTheme}
          onApplyDedication={handleApplyDedication}
          onFocusLanguage={handleFocusLanguage}
          onNextSpot={handleNextSpot}
          onClearFocus={handleClearFocus}
        />
      )}
    </>
  )
}
