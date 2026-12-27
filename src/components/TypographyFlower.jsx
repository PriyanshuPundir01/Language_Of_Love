import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vertex = `
  attribute vec3 iPos0, iPos1, iTan0, iTan1, iNrm0, iNrm1, iHinge;
  attribute vec4 iUV, iShape, iFrom, iColor, iMeta;

  uniform float uTime, uGrow, uAssemble, uBudScale, uBloom, uLeaf, uLeafOpen, uSway, uBreezeX, uBreezeY;
  uniform float uHighlightId, uHighlightMix, uZoneMix;
  uniform vec3 uB0, uB1, uB2, uB3, uHeadBase, uFocusPos;

  varying vec2 vUv;
  varying vec4 vRect;
  varying vec3 vColor;
  varying float vVis, vFly, vHi, vZone;

  vec3 bez(float t) {
    float s = 1.0 - t;
    return s*s*s*uB0 + 3.0*s*s*t*uB1 + 3.0*s*t*t*uB2 + t*t*t*uB3;
  }
  mat3 rotZX(float az, float ax) {
    float cz = cos(az), sz = sin(az), cx = cos(ax), sx = sin(ax);
    return mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx);
  }

  void main() {
    float comp = iMeta.x;
    float seed = iColor.w;
    vUv = uv;
    vRect = iUV;
    vHi = (uHighlightId >= -0.5 && abs(iMeta.w - uHighlightId) < 0.5) ? 1.0 : 0.0;
    vec2 p = position.xy;
    float len = iShape.x, h = iShape.y;

    float local, uo;
    if (comp < 0.5) {
      local = clamp((uGrow * 1.07 - iFrom.w) / 0.07, 0.0, 1.0);
      uo = 1.0;
    } else if (comp < 1.5) {
      local = clamp((uLeaf - iFrom.w * 0.72) / 0.28, 0.0, 1.0);
      uo = smoothstep(0.0, 1.0, clamp((uLeafOpen - iMeta.y * 0.6) / 0.4, 0.0, 1.0));
    } else {
      local = clamp((uAssemble - iFrom.w * 0.94) / 0.06, 0.0, 1.0);
      uo = comp < 2.5 ? 1.0 : smoothstep(0.0, 1.0, clamp((uBloom - iMeta.y) / 0.26, 0.0, 1.0));
    }

    vec3 d0 = iPos0 - iHinge, d1 = iPos1 - iHinge;
    vec3 target = iHinge + normalize(mix(d0, d1, uo) + 1e-6) * mix(length(d0), length(d1), uo);
    vec3 T = normalize(mix(iTan0, iTan1, uo));
    vec3 N = normalize(mix(iNrm0, iNrm1, uo));
    N = normalize(N - dot(N, T) * T);

    float scale = 1.0;
    if (comp > 1.5) {
      target = bez(uGrow) + uBudScale * (target - uHeadBase);
      scale = uBudScale;
    }

    float sw = iMeta.z * uSway * (1.0 - 0.75 * uHighlightMix);
    mat3 R = rotZX(
      sw * (0.028 * sin(uTime * 0.5) + uBreezeX),
      sw * (0.02 * sin(uTime * 0.37 + 1.3) + uBreezeY)
    );
    target = R * target; T = R * T; N = R * N;
    vec3 B = cross(N, T);

    float e = 1.0 - pow(1.0 - local, 3.0);
    float settle = smoothstep(0.55, 1.0, local);
    float flyScale = mix(max(scale, 0.78), scale, settle);
    len *= flyScale; h *= flyScale;

    vec3 surf = T * (p.x * len) + B * (p.y * h)
              + N * (iShape.z * flyScale * 4.0 * p.x * p.x + iShape.w * flyScale * 4.0 * p.y * p.y);

    vec3 O = target + iFrom.xyz;
    if (O.y < 0.2) O.y = 0.2 + fract(seed * 13.0);
    vec3 swirl = vec3(sin(seed * 81.0), 0.4 + cos(seed * 37.0) * 0.5, cos(seed * 53.0)) * 0.9;
    vec3 C = mix(O, target, 0.45) + swirl + cross(normalize(target - O + 1e-5), vec3(0.0, 1.0, 0.0)) * 1.1;
    vec3 pos = (1.0 - e) * (1.0 - e) * O + 2.0 * (1.0 - e) * e * C + e * e * target;

    vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 bill = (camRight * p.x * len + camUp * p.y * h) * mix(0.65, 1.0, e);
    vec3 wp = pos + mix(bill, surf, settle);

    float zone = 0.0;
    if (uHighlightMix > 0.001) {
      vec3 toCam = normalize(cameraPosition - wp);
      if (vHi > 0.5) {
        wp += toCam * (0.065 * uHighlightMix);
      } else if (uZoneMix > 0.001) {
        float dFocus = distance(target, uFocusPos);
        zone = (1.0 - smoothstep(0.16, 0.95, dFocus)) * uZoneMix;
        wp -= toCam * (0.14 * zone * uHighlightMix);
      }
    }
    vZone = zone;

    vVis = smoothstep(0.02, 0.45, local);
    vFly = 1.0 - settle;

    vec3 V = normalize(cameraPosition - wp);
    vec3 L = normalize(vec3(0.45, 0.85, 0.55));
    float diff = abs(dot(N, L));
    float rim = pow(1.0 - abs(dot(N, V)), 3.0);
    vec3 base = iColor.rgb;
    vColor = base * (0.28 + 0.8 * diff) * vec3(1.0, 0.95, 0.97)
           + vec3(1.0, 0.86, 0.62) * rim * 0.12 * (0.3 + dot(base, vec3(0.33)));
    if (wp.y < 0.0) vVis = 0.0;

    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  }
`

const fragHead = `
  uniform sampler2D uMap;
  uniform vec2 uAtlasSize;
  uniform float uTime, uHighlightMix;
  varying vec2 vUv;
  varying vec4 vRect;
  varying vec3 vColor;
  varying float vVis, vFly, vHi, vZone;
  vec2 atlasUv() {
    float x = gl_FrontFacing ? vUv.x : 1.0 - vUv.x;
    return vec2(mix(vRect.x, vRect.z, x), mix(vRect.y, vRect.w, vUv.y));
  }
`

const solidVertex = vertex
const solidFragment = fragHead + `
  void main() {
    if (vVis < 0.004) discard;
    vec2 uv = atlasUv();
    float a = texture2D(uMap, uv).a;

    float lodFactor = clamp(length(fwidth(uv * uAtlasSize)) * 0.22, 0.0, 1.0);
    float boostedA = a * mix(1.0, 1.68, lodFactor);
    float aa = clamp(fwidth(a) * 0.75, 0.025, 0.18);
    float thresh = mix(0.31, 0.24, lodFactor);
    float edge = smoothstep(thresh - aa, thresh + aa, boostedA);

    float cov = edge * smoothstep(0.02, 0.38, vVis);
    if (cov < mix(0.34, 0.20, lodFactor)) discard;

    float hi = vHi * uHighlightMix;
    float pulse = 1.0 + 0.18 * sin(uTime * 3.4);
    float dim = mix(1.0, mix(0.55, 0.42, vZone), uHighlightMix * (1.0 - vHi));
    vec3 neon = vColor * (1.0 + 1.85 * hi * pulse) + pow(max(vColor, vec3(0.001)), vec3(0.65)) * 0.45 * hi;
    vec3 col = (neon * (1.06 + 0.35 * vFly) + vec3(1.0, 0.9, 0.75) * 0.08 * vFly) * dim;
    gl_FragColor = vec4(col, cov);
  }
`

const glowVertex = vertex
const glowFragment = fragHead + `
  void main() {
    float hi = vHi * uHighlightMix;
    float flyAmt = vFly * vVis * 0.35;
    float hiAmt = hi * vVis * (0.95 + 0.25 * sin(uTime * 3.4));
    if (flyAmt < 0.005 && hiAmt < 0.005) discard;
    float halo = texture2D(uMap, atlasUv(), 2.2).a;
    vec3 neonCol = max(vColor * 1.4, pow(max(vColor, vec3(0.001)), vec3(0.65)));
    gl_FragColor = vec4(vColor * halo * flyAmt + neonCol * halo * hiAmt * 1.4, 1.0);
  }
`

export default function TypographyFlower({ atlas, flower, uniforms }) {
  const glowRef = useRef()
  const geometry = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1, 4, 1)
    const g = new THREE.InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.getAttribute('position'))
    g.setAttribute('uv', base.getAttribute('uv'))
    const four = new Set(['iUV', 'iShape', 'iFrom', 'iColor', 'iMeta'])
    for (const [k, arr] of Object.entries(flower.attributes)) {
      g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, four.has(k) ? 4 : 3))
    }
    g.instanceCount = flower.count
    return g
  }, [flower])

  useEffect(() => () => geometry.dispose(), [geometry])

  const [solid, glow] = useMemo(() => {
    const u = { ...uniforms, uMap: { value: atlas.texture }, uAtlasSize: { value: new THREE.Vector2(atlas.canvas.width, atlas.canvas.height) } }
    return [
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: solidVertex,
        fragmentShader: solidFragment,
        side: THREE.DoubleSide,
        transparent: false,
        alphaToCoverage: true,
        depthWrite: true,
        blending: THREE.NormalBlending,
      }),
      new THREE.ShaderMaterial({
        uniforms: u, vertexShader: glowVertex, fragmentShader: glowFragment, side: THREE.DoubleSide,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    ]
  }, [uniforms, atlas])

  useFrame(() => {
    if (!glowRef.current) return
    glowRef.current.visible =
      uniforms.uHighlightMix.value > 0.01 ||
      uniforms.uAssemble.value < 0.999 ||
      uniforms.uLeaf.value < 0.999 ||
      uniforms.uGrow.value < 0.999
  })

  return (
    <group>
      <mesh geometry={geometry} material={solid} frustumCulled={false} renderOrder={1} />
      <mesh ref={glowRef} geometry={geometry} material={glow} frustumCulled={false} renderOrder={2} />
    </group>
  )
}
