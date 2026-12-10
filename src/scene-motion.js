import * as T from 'three'
import { createDancer } from './person-dance.js'

function makeSnow() {
  const count = 3200
  const geometry = new T.BufferGeometry()
  const seeds = Float32Array.from({ length: count * 3 }, () => Math.random())
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, span: { value: 4 }, pixelRatio: { value: 1 } },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float time, span, pixelRatio;
      varying float opacity;
      void main() {
        float seed = position.x * 31.7 + position.z * 67.3;
        float high = fract(position.y - time * (.055 + .055 * position.x));
        vec3 world = vec3((position.x - .5) * 4., high * 1.75, (position.z - .5) * 4.);
        world.x += .065 * sin(time * .74 + seed) + .07 * high;
        world.z += .024 * cos(time * .61 + seed);
        vec4 mv = modelViewMatrix * vec4(world * span, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = pixelRatio * clamp(span * (2.8 + fract(seed) * 2.8) / max(.1, -mv.z), 1., 5.);
        opacity = (.4 + .45 * fract(seed)) * smoothstep(0., .09, high) * smoothstep(0., .08, 1. - high);
      }`,
    fragmentShader: `
      varying float opacity;
      void main() {
        float d = length(gl_PointCoord - .5);
        if (d > .5) discard;
        gl_FragColor = vec4(.87, .93, 1., opacity * (1. - smoothstep(.17, .5, d)));
        #include <colorspace_fragment>
      }`,
  })
  const field = new T.Points(geometry, material)
  field.frustumCulled = false
  return field
}

// One animation frame serves weather, the dancer and any pending LED frame.
// With a still scene only a timer for the next short routine is needed.
export function createSceneMotion(scene, render) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let snow, dancer, dancing = false, visible = false
  let raf = 0, timer = 0, last = 0, span = 4, pixelRatio = 1
  function requestFrame() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick)
  }
  function tick(now) {
    raf = 0
    const dt = last ? Math.min((now - last) / 1000, .12) : 0
    last = now
    if (snow?.visible) snow.material.uniforms.time.value += dt
    if (dancing && !dancer.advance(dt)) {
      dancing = false
      scheduleDance()
    }
    render()
    if (snow?.visible || dancing) requestFrame()
    else last = 0
  }
  function startDance() {
    if (dancing) return 'already dancing'
    if (!visible || !dancer || document.hidden) return 'unavailable'
    clearTimeout(timer)
    dancer.start()
    dancing = true
    requestFrame()
    return 'started'
  }
  function scheduleDance(first = false) {
    clearTimeout(timer)
    if (visible && dancer && !document.hidden && !reducedMotion.matches) {
      timer = setTimeout(startDance, first ? 1800 : 8000 + Math.random() * 13000)
    }
  }
  function resetMotion() {
    if (dancing) dancer.reset()
    dancing = false
    last = 0
    scheduleDance(true)
    requestFrame()
  }
  document.addEventListener('visibilitychange', resetMotion)
  reducedMotion.addEventListener('change', resetMotion)
  return {
    requestFrame, startDance,
    attach(figure) {
      dancer = createDancer(figure)
      scheduleDance(true)
    },
    showPerson(value) {
      if (value === visible) return
      visible = value
      resetMotion()
    },
    setScale(size, ratio) {
      span = size
      pixelRatio = ratio
      if (snow) {
        snow.material.uniforms.span.value = span
        snow.material.uniforms.pixelRatio.value = ratio
      }
    },
    toggleSnow() {
      if (!snow) {
        snow = makeSnow()
        snow.visible = false
        snow.material.uniforms.span.value = span
        snow.material.uniforms.pixelRatio.value = pixelRatio
        scene.add(snow)
      }
      snow.visible = !snow.visible
      requestFrame()
      return snow.visible
    },
  }
}
