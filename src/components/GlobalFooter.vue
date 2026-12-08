<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <a-layout-footer class="global-footer">
    <span class="code-mark" aria-hidden="true">TM</span>
    <span><RouterLink :to="{ name: 'home' }">TraceMemo 记忆追溯</RouterLink> by 空云</span>
  </a-layout-footer>
</template>

<style scoped>
.global-footer {
  position: fixed;
  z-index: 10;
  inset: auto 0 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: var(--footer-height);
  padding: 0 12px env(safe-area-inset-bottom, 0px);
  background: #fff;
  border-top: 1px solid #e8edf4;
  color: #52617a;
  font-size: 13px;
}

.code-mark {
  padding: 2px 6px;
  border-radius: 5px;
  background: #edf5ff;
  color: #0958d9;
  font-family: monospace;
}

.global-footer a {
  color: #0958d9;
}

.global-footer a:hover,
.global-footer a:focus-visible {
  text-decoration: underline;
}
</style>
