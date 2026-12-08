<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
const logo = '/logo-tm.svg'

const props = defineProps<{ focusX?: number }>()
const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
let disposed = false
let cleanup = () => {}

async function start() {
  const image = new Image()
  image.src = logo
  await image.decode()
  const surface = canvas.value
  const ctx = surface?.getContext('2d')
  if (disposed || !surface || !ctx) return

  const width = 112
  const height = 80
  const sample = document.createElement('canvas')
  sample.width = width
  sample.height = height
  const mask = sample.getContext('2d')
  if (!mask) return
  const scale = Math.min(width / image.width, height / image.height)
  const w = image.width * scale
  const h = image.height * scale
  mask.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
  const pixels = mask.getImageData(0, 0, width, height).data
  const points: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = []
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]! < 80 || pixels[i + 2]! < pixels[i]! + 20) continue
    const longitude = Math.random() * 2 * Math.PI
    const latitude = Math.random() * 2 - 1
    const ring = Math.sqrt(1 - latitude * latitude) * 25
    points.push({
      x: ((i / 4) % width) - width / 2,
      y: Math.floor(i / 4 / width) - height / 2,
      z: (Math.random() - 0.5) * 5,
      sx: ring * Math.cos(longitude),
      sy: latitude * 25,
      sz: ring * Math.sin(longitude),
    })
  }
  if (!points.length) return
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  surface.width = width * ratio
  surface.height = height * ratio
  ctx.scale(ratio, ratio)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let angle = 0
  let focus = 0
  let elapsed = 0
  let last = 0
  let frame = 0
  let visible = true
  function draw(time: number) {
    const progress = Math.min(time / 1.35, 1)
    const blend = progress * progress * (3 - 2 * progress)
    const spread = 1 - focus * 0.05
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    ctx!.clearRect(0, 0, width, height)
    for (const p of points) {
      const x = (p.sx + (p.x - p.sx) * blend) * spread
      const y = (p.sy + (p.y - p.sy) * blend) * spread
      const z = (p.sz + (p.z - p.sz) * blend) * (1 - focus * 0.65)
      const depth = z * cos - x * sin
      const perspective = 200 / (200 - depth)
      ctx!.fillStyle = depth > 0 ? '#409de6' : '#81c9f4'
      ctx!.fillRect(
        width / 2 + (x * cos + z * sin) * perspective,
        height / 2 + y * perspective,
        0.95 * perspective,
        0.95 * perspective,
      )
    }
    ready.value = true
  }
  function tick(now: number) {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
    elapsed += dt
    const ease = 1 - Math.exp(-7 * dt)
    const aim = props.focusX
    focus += ((aim === undefined ? 0 : 1) - focus) * ease
    if (aim !== undefined) {
      const target = (Math.max(-1, Math.min(1, aim)) * Math.PI) / 15
      // 从任意自转角度沿最短路径转回镜片方向。
      const delta = target - angle
      angle += Math.atan2(Math.sin(delta), Math.cos(delta)) * ease
    } else if (elapsed > 1.35) {
      angle += dt * 0.32
    }
    last = now
    draw(elapsed)
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    last = 0
    if (motion.matches) {
      elapsed = 1.35
      angle = 0
      focus = 0
      draw(elapsed)
    } else if (visible && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    sync()
  })
  observer.observe(surface)
  motion.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  cleanup = () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    motion.removeEventListener('change', sync)
    document.removeEventListener('visibilitychange', sync)
  }
  sync()
}
onMounted(() =>
  start().catch(() => {
    ready.value = false
  }),
)
onUnmounted(() => {
  disposed = true
  cleanup()
})
</script>
<template>
  <span class="particle-mark" aria-hidden="true">
    <img v-if="!ready" :src="logo" alt="" />
    <canvas ref="canvas" />
  </span>
</template>
<style scoped>
.particle-mark {
  position: relative;
  display: block;
  width: 112px;
  height: 80px;
}
canvas,
img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
