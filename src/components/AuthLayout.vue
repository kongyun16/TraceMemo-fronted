<script setup lang="ts">
const logo = '/logo-tm.svg'
defineProps<{ title: string; description: string }>()
</script>

<template>
  <section class="auth-page">
    <div class="auth-card">
      <header class="auth-heading">
        <img :src="logo" alt="TraceMemo" width="44" height="44" />
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </header>
      <slot />
    </div>
    <p class="auth-note">让每一次回答，都有据可查。</p>
  </section>
</template>

<style scoped>
.auth-page {
  position: relative;
  isolation: isolate;
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  color: #18243b;
}
.auth-card {
  padding: 36px;
  background: #ffffffed;
  border: 1px solid #fff;
  border-radius: 20px;
  box-shadow:
    0 20px 70px #3159840c,
    0 2px 8px #31598404;
}
.auth-heading {
  margin-bottom: 28px;
}
.auth-heading img {
  object-fit: contain;
  margin-bottom: 18px;
}
h1 {
  margin: 0 0 8px;
  font-size: 28px;
  line-height: 1.35;
  font-weight: 750;
}
.auth-heading p {
  margin: 0;
  color: #61748b;
  font-size: 14px;
  line-height: 1.7;
}
.auth-note {
  text-align: center;
  color: #61748b;
  margin: 22px 0 0;
  font-size: 13px;
}
:deep(.ant-form-item) {
  margin-bottom: 20px;
}
:deep(.ant-input),
:deep(.ant-input-affix-wrapper) {
  min-height: 48px;
  border-radius: 10px;
  background: #f8faff;
  border-color: #dce5ef;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease;
}
:deep(.ant-input-affix-wrapper .ant-input) {
  min-height: auto;
  border-radius: 0;
  background: transparent;
}
:deep(.ant-form-item-extra) {
  margin-top: 6px;
  font-size: 12px;
  color: #61748b;
}
:deep(.ant-input::placeholder) {
  color: #8796aa;
}
:deep(.ant-input:focus),
:deep(.ant-input-affix-wrapper-focused) {
  border-color: #529aff;
  box-shadow: 0 0 0 3px #1677ff12;
  background: #fff;
}
:deep(.ant-btn-primary) {
  height: 48px;
  border-radius: 10px;
  font-weight: 600;
  box-shadow: 0 4px 12px #1677ff20;
  transition:
    background 160ms ease,
    box-shadow 160ms ease;
}
:deep(.ant-btn-primary:hover) {
  box-shadow: 0 6px 16px #1677ff2b;
}
:deep(.ant-btn-primary:active) {
  box-shadow: 0 2px 6px #1677ff18;
}
:deep(.ant-btn-primary:focus-visible),
:deep(.tips a:focus-visible) {
  outline: 3px solid #91bfff;
  outline-offset: 3px;
}
:deep(.tips) {
  margin-top: 22px;
  text-align: center;
  color: #61748b;
  font-size: 14px;
}
:deep(.tips a) {
  margin-left: 6px;
  color: #0958d9;
}
:deep(.tips a:hover),
:deep(.tips a:focus-visible) {
  text-decoration: underline;
}
@media (max-width: 480px) {
  .auth-card {
    padding: 24px;
  }
}
</style>
