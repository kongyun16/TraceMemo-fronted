<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import HeroParticleLogo from '@/components/HeroParticleLogo.vue'
import { useLoginStore } from '@/stores/LoginUserStore'
const store = useLoginStore()
const stages = [
  {
    label: '待审核',
    date: '12 月 11 日',
    source: '12 月 7 日 · 周会纪要，第 2 段',
    note: '新的改期提议正在等待审核，当前承诺继续有效。',
    quote: '样片本周五交付，林青负责。',
  },
  {
    label: '已确认',
    date: '12 月 14 日',
    source: '12 月 9 日 · 客户确认单，第 1 段',
    note: '经理已确认改期。新会话采用新日期，原值保留在历史中。',
    quote: '样片交付改为下周一，负责人不变。',
  },
  {
    label: '已撤销',
    date: '日期待确认',
    source: '12 月 10 日 · 撤销记录',
    note: '客户撤回了承诺，旧日期不会自动恢复。',
    quote: '交付日期待定，撤销此前确认。',
  },
]
const active = ref(1)
const current = computed(() => stages[active.value]!)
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
      <div class="hero-actions">
        <RouterLink :to="store.loginUser.id ? '/user/profile' : '/user/login'"
          ><a-button type="primary" size="large"
            >{{ store.loginUser.id ? '进入个人中心' : '登录工作台' }}
            <span aria-hidden="true">↗</span></a-button
          ></RouterLink
        >
        <a href="#memory-demo" class="demo-link"
          >看看记忆如何更新 <span aria-hidden="true">↓</span></a
        >
      </div>
    </section>
    <section id="memory-demo" class="memory-demo" aria-labelledby="demo-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">交互示例 · 青禾宣传片</p>
          <h2 id="demo-title">同一个问题，跟随事实变化。</h2>
        </div>
        <p>切换审核状态，看看新会话会怎样回答。</p>
      </div>
      <div class="demo-grid">
        <div class="evidence">
          <h3>项目事实的生命周期</h3>
          <div class="stage-tabs" role="group" aria-label="选择审核状态">
            <button
              v-for="(stage, index) in stages"
              :key="stage.label"
              :aria-pressed="active === index"
              :class="{ selected: active === index }"
              @click="active = index"
            >
              {{ stage.label }}
            </button>
          </div>
          <div class="source-document">
            <span class="source-label">原文依据</span>
            <Transition name="fact" mode="out-in"
              ><blockquote :key="active">“{{ current.quote }}”</blockquote></Transition
            >
            <p>{{ current.source }}</p>
          </div>
          <p class="state-note">{{ current.note }}</p>
        </div>
        <div class="answer-panel">
          <div class="conversation-label"><span class="status-dot" />新会话</div>
          <div class="question">这个项目的样片哪天交？</div>
          <Transition name="fact" mode="out-in">
            <div :key="active" class="answer" aria-live="polite">
              <img src="/logo-tm.svg" width="28" height="28" alt="" />
              <div>
                <span class="answer-context">青禾项目 · 样片交付</span
                ><strong>{{ current.date }}</strong>
                <p>{{ active === 2 ? '暂无已确认的交付日期。' : '当前已确认的交付日期。' }}</p>
                <span class="citation">{{ current.source }}</span>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </section>
    <section class="capabilities" aria-label="核心能力">
      <article>
        <span class="feature-icon" aria-hidden="true">↳</span>
        <h2>留住原文</h2>
        <p>会议纪要与客户确认分段保存，每项事实都能回到具体出处。</p>
      </article>
      <article>
        <span class="feature-icon" aria-hidden="true">⇄</span>
        <h2>核对变化</h2>
        <p>并排比较旧值与新提议，由项目经理确认、更正或撤销。</p>
      </article>
      <article>
        <span class="feature-icon" aria-hidden="true">↗</span>
        <h2>跨会话延续</h2>
        <p>换一位成员，开启新对话，依然查到项目当前已确认的事实。</p>
      </article>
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
  min-height: 80vh;
}
.intro {
  line-height: 1.9;
  max-width: 650px;
}
.mobile-break {
  display: none;
}
.hero-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 28px;
}
.hero-actions :deep(.ant-btn) {
  height: 46px;
  padding-inline: 24px;
  font-weight: 600;
}
.demo-link {
  color: #526c8c;
  font-size: 14px;
}
.memory-demo {
  padding: 40px clamp(20px, 5vw, 64px) 48px;
  scroll-margin-top: 24px;
}
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 20px;
  margin-bottom: 24px;
}
.section-heading h2 {
  font-size: clamp(22px, 3vw, 29px);
  letter-spacing: -0.04em;
  margin: 0;
}
.section-heading > p {
  font-size: 13px;
  color: #6a7d95;
  margin: 0;
}
.eyebrow {
  font-size: 12px;
  color: #3575bd;
  margin-bottom: 10px;
}
.demo-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border: 1px solid #dce6f2;
  border-radius: 16px;
  overflow: hidden;
}
.evidence {
  padding: 30px;
  background: #fff;
}
.evidence h3 {
  font-size: 15px;
  margin: 0 0 18px;
}
.stage-tabs {
  display: flex;
  gap: 6px;
  padding: 4px;
  border-radius: 9px;
  background: #f0f5fb;
}
.stage-tabs button {
  flex: 1;
  padding: 9px 4px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  font: inherit;
  font-size: 13px;
  color: #61748b;
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s;
}
.stage-tabs button.selected {
  background: #fff;
  color: #1677ff;
  box-shadow: 0 1px 4px #173c6510;
}
.stage-tabs button:focus-visible,
.demo-link:focus-visible {
  outline: 2px solid #1677ff;
  outline-offset: 3px;
}
.source-document {
  margin-top: 24px;
  padding-left: 16px;
  border-left: 2px solid #b6d9ff;
}
.source-label {
  font-size: 11px;
  color: #7a8da4;
}
blockquote {
  font-size: 16px;
  line-height: 1.8;
  margin: 12px 0;
  min-height: 58px;
}
.source-document p {
  font-size: 12px;
  color: #7a8da4;
}
.state-note {
  font-size: 13px;
  line-height: 1.8;
  color: #647891;
  margin: 24px 0 0;
  min-height: 48px;
}
.answer-panel {
  padding: 30px;
  background: linear-gradient(145deg, #f3f8ff, #eaf3ff);
  border-left: 1px solid #dce6f2;
}
.conversation-label {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: #6683a7;
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #3d8cdd;
  box-shadow: 0 0 0 4px #3d8cdd12;
}
.question {
  margin: 26px 0;
  margin-left: auto;
  width: fit-content;
  padding: 12px 18px;
  background: white;
  border: 1px solid #dbe8f7;
  border-radius: 12px 12px 2px 12px;
  font-size: 14px;
}
.answer {
  display: flex;
  gap: 14px;
  padding: 20px 0;
}
.answer-context {
  display: block;
  font-size: 11px;
  color: #7288a3;
  margin-bottom: 10px;
}
.answer strong {
  display: block;
  font-size: 30px;
  color: #196bc7;
  letter-spacing: -0.04em;
}
.answer p {
  color: #647891;
  font-size: 13px;
  margin: 10px 0 18px;
}
.citation {
  display: inline-block;
  font-size: 11px;
  padding: 6px 9px;
  border: 1px solid #cbdff7;
  border-radius: 5px;
  color: #4776ad;
}
.capabilities {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 32px clamp(20px, 5vw, 64px) 56px;
  border-top: 1px solid #e7eef7;
  gap: 40px;
}
.feature-icon {
  color: #1677ff;
  font-size: 28px;
}
.capabilities h2 {
  font-size: 17px;
  margin: 12px 0;
}
.capabilities p {
  color: #647891;
  font-size: 14px;
  line-height: 1.9;
  margin: 0;
}
.fact-enter-active,
.fact-leave-active {
  transition:
    opacity 0.18s,
    transform 0.18s;
}
.fact-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.fact-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
@media (max-width: 760px) {
  .demo-grid {
    grid-template-columns: 1fr;
  }
  .answer-panel {
    border-left: 0;
    border-top: 1px solid #dce6f2;
  }
  .section-heading {
    display: block;
  }
  .section-heading > p {
    margin-top: 12px;
  }
  .capabilities {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}
@media (max-width: 480px) {
  .title { font-size: 36px; }
  .title span { display: block; white-space: nowrap; }
  .hero-actions {
    flex-direction: column;
    gap: 18px;
  }
  .mark-row code {
    font-size: 10px;
  }
  .mobile-break {
    display: initial;
  }
  .evidence,
  .answer-panel {
    padding: 22px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lens {
    display: none;
  }
  .fact-enter-active,
  .fact-leave-active {
    transition: none;
  }
  html {
    scroll-behavior: auto;
  }
}
</style>
