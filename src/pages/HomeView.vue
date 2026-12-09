<script setup lang="ts">
import { ref } from 'vue'
import HomeChatEntry from '@/components/HomeChatEntry.vue'
import HeroParticleLogo from '@/components/HeroParticleLogo.vue'
const lens = ref<{ x: number; y: number; width: number }>()
const diameter = 132
const zoom = 1.65
const headline = ['让项目记忆，', '有据可循。']
function moveLens(event: PointerEvent) {
  if (
    event.pointerType !== 'mouse' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    lens.value = undefined
    return
  }
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
  lens.value = {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
    width: bounds.width,
  }
}
</script>
<template>
  <main class="home-page">
    <section class="hero">
      <div class="mark-row" aria-hidden="true">
        <code>project.memory</code>
        <HeroParticleLogo :focus-x="lens?.width ? (2 * lens.x) / lens.width - 1 : undefined" />
        <code>source.verified</code>
      </div>
      <div
        class="headline"
        @pointerenter="moveLens"
        @pointermove="moveLens"
        @pointerleave="lens = undefined"
        @pointercancel="lens = undefined"
      >
        <h1 class="title">
          {{ headline[0] }}<span>{{ headline[1] }}</span>
        </h1>
        <div
          v-if="lens"
          class="lens"
          aria-hidden="true"
          :style="{
            left: lens.x + 'px',
            top: lens.y + 'px',
            width: diameter + 'px',
            height: diameter + 'px',
          }"
        >
          <div
            class="title lens-copy"
            :style="{
              width: lens.width + 'px',
              transform: `translate(${diameter / 2 - lens.x * zoom}px, ${diameter / 2 - lens.y * zoom}px) scale(${zoom})`,
            }"
          >
            {{ headline[0] }}<span>{{ headline[1] }}</span>
          </div>
        </div>
      </div>

      <p class="intro">
        从一份会议纪要，到一次可靠回答。<br
          class="mobile-break"
        />让每项承诺都有来源，让每次变更都能追溯。
      </p>
      <HomeChatEntry />
    </section>
  </main>
</template>
<style scoped>
main {
  background: #fff;
  border-inline: 1px solid #dce6f2;
  overflow: hidden;
  color: #172b49;
}
.hero {
  position: relative;
  isolation: isolate;
  text-align: center;
  padding: clamp(42px, 6vw, 86px) 20px 48px;
}
.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(
    ellipse 220px 104px at 50% calc(clamp(42px, 6vw, 86px) + 37px),
    #e8f3ff,
    transparent
  );
}
.lab-index,
.mark-row code {
  font:
    600 12px/1.5 Consolas,
    monospace;
  color: #335e8c;
  letter-spacing: 0.045em;
}
.lab-index {
  position: absolute;
  top: 22px;
  left: 28px;
}
.mark-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: clamp(12px, 4vw, 54px);
}
.mark-row code:first-child {
  justify-self: end;
  transform: rotate(-3deg);
}
.mark-row code:last-child {
  justify-self: start;
  transform: rotate(3deg);
}
.ready-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 18px 0 22px;
  padding: 4px 12px;
  border: 1px solid #cee1fa;
  border-radius: 20px;
  background: #f3f8ff;
  color: #375e8c;
  font-size: 12px;
}
.ready-badge::before {
  content: '';
  width: 6px;
  height: 6px;
  background: #1677ff;
  border-radius: 50%;
}
.headline {
  position: relative;
  width: fit-content;
  max-width: 100%;
  margin-inline: auto;
}
.lens {
  position: absolute;
  z-index: 1;
  overflow: hidden;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  background: #fff;
  box-shadow:
    0 0 0 1px #91b9ee,
    0 0 0 5px #ffffffcc,
    0 8px 24px #264e7930;
}
.lens-copy {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: top left;
}
@media (max-width: 560px) {
  .lab-index {
    display: none;
  }
}

.title {
  margin: 0;
  font-weight: 800;
  font-size: clamp(40px, 5.4vw, 76px);
  line-height: 1.2;
  letter-spacing: -0.055em;
}
.title span {
  color: #1677ff;
}
.hero p {
  margin: 18px auto 40px;
  color: #566981;
  font-size: 16px;
}
</style>

<style scoped>
.home-page {
  min-height: calc(100dvh - 120px);
}
.hero {
  padding-bottom: 80px;
}
.intro {
  line-height: 1.9;
  max-width: 720px;
}
.mobile-break {
  display: none;
}
@media (max-width: 480px) {
  .title {
    font-size: 36px;
  }
  .title span {
    display: block;
    white-space: nowrap;
  }
  .mark-row code {
    font-size: 10px;
  }
  .mobile-break {
    display: initial;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lens {
    display: none;
  }
}
</style>
