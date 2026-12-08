<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
const props = defineProps<{ menuItems: { key: string; label: string; to: RouteLocationRaw }[] }>()
const route = useRoute()
const router = useRouter()
const selectedKeys = computed(() =>
  props.menuItems.filter(({ to }) => route.path === router.resolve(to).path).map(({ key }) => key),
)
</script>
<template>
  <a-layout-header class="global-header">
    <div class="header-inner">
      <RouterLink class="brand" :to="{ name: 'home' }">
        <img src="/logo-tm.svg" alt="" width="34" height="34" />
        <span class="wordmark"><b>Trace</b>Memo<i aria-hidden="true">.</i></span>
      </RouterLink>
      <!-- 导航菜单 -->
      <nav class="navigation" aria-label="主导航">
        <a-menu mode="horizontal" :selected-keys="selectedKeys">
          <a-menu-item v-for="item in menuItems" :key="item.key">
            <RouterLink :to="item.to">{{ item.label }}</RouterLink>
          </a-menu-item>
        </a-menu>
      </nav>
      <div class="user-area"><span class="brand-note">记忆追溯</span></div>
    </div>
  </a-layout-header>
</template>
<style scoped>
.global-header {
  height: auto;
  padding: 0;
  line-height: normal;
  background: #fff;
  border-bottom: 1px solid #e8edf4;
}

.header-inner {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 24px;
  max-width: 1280px;
  min-height: 64px;
  border-inline: 1px solid #dce6f2;
  margin-inline: auto;
  padding-inline: clamp(16px, 4vw, 48px);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #18243b;
  font-size: 20px;
  font-weight: 700;
}

.wordmark {
  font-size: 24px;
  font-weight: 400;
  letter-spacing: -0.06em;
}
.wordmark b {
  font-weight: 750;
}
.wordmark i {
  color: #1677ff;
  font-style: normal;
}
.brand img {
  object-fit: contain;
}

.user-area {
  display: flex;
  align-items: center;
  gap: 20px;
}
.brand-note {
  font:
    600 12px/1.5 Consolas,
    monospace;
  letter-spacing: 0.065em;
  color: #335e8c;
}
@media (max-width: 900px) {
  .brand-note {
    display: none;
  }
}
.user-trigger {
  padding: 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.user-trigger:hover,
.user-trigger:focus-visible {
  background: #edf5ff;
}

.navigation :deep(.ant-menu) {
  line-height: 63px;
  border-bottom: 0;
}

@media (max-width: 560px) {
  .header-inner {
    gap: 0;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .brand {
    min-height: 58px;
    justify-self: start;
  }

  .user-area {
    grid-column: 2;
    grid-row: 1;
  }

  .navigation {
    grid-column: 1 / -1;
    border-top: 1px solid #eef2f7;
  }

  .navigation :deep(.ant-menu) {
    line-height: 44px;
  }
}
</style>
