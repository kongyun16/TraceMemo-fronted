<script setup lang="ts">
import { RouterView } from 'vue-router'
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalFooter from '@/components/GlobalFooter.vue'
const menuItems = [
  { key: '/', label: '首页', to: { name: 'home' } },
  { key: '/system/health', label: '连接检查', to: { name: 'health' } },
]
</script>
<template>
  <a-layout class="basic-layout">
    <GlobalHeader :menu-items="menuItems" />
    <a-layout-content class="page-content"><RouterView /></a-layout-content>
    <GlobalFooter />
  </a-layout>
</template>
<style scoped>
.basic-layout {
  --footer-height: calc(52px + env(safe-area-inset-bottom, 0px));
  min-height: 100vh;
  min-height: 100dvh;
  padding-bottom: var(--footer-height);
  background: #f8fafc;
}
.page-content {
  width: 100%;
  max-width: 1280px;
  min-width: 0;
  margin-inline: auto;
  padding: clamp(16px, 4vw, 48px);
}
</style>
