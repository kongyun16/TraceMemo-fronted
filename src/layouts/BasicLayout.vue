<script setup lang="ts">
import { RouterView } from 'vue-router'
import { computed } from 'vue'
import { useLoginStore } from '@/stores/LoginUserStore'
import GlobalHeader from '@/components/GlobalHeader.vue'
import GlobalFooter from '@/components/GlobalFooter.vue'
const loginUserStore = useLoginStore()
//TODO:做一个酷炫的动画在登录之前
// key 使用路由路径，便于统一识别管理员菜单。
const originItems = [
  { key: '/', label: '首页', to: { name: 'home' } },
  { key: '/projects', label: '我的项目', to: { name: '我的项目' } },
  { key: '/system/health', label: '连接检查', to: { name: 'health' } },
  { key: '/admin/userManage', label: '用户管理', to: { name: '用户管理' } },
]

const filterMenus = (menus: typeof originItems) =>
  menus.filter((menu) => {
    if (menu.key === '/admin' || menu.key.startsWith('/admin/')) {
      return loginUserStore.loginUser.userRole === 'admin'
    }
    return true
  })

const menuItems = computed(() => filterMenus(originItems))
</script>
<template>
  <a-layout
    class="basic-layout"
    :class="{ 'auth-layout': ['用户登录', '用户注册'].includes(String($route.name)) }"
  >
    <GlobalHeader v-if="$route.name !== '应用详情'" :menu-items="menuItems" />
    <a-layout-content
      class="page-content"
      :class="{
        'home-content': $route.name === 'home',
        'workspace-content': $route.name === '应用详情',
      }"
    >
      <RouterView :key="$route.path" />
    </a-layout-content>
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

.basic-layout.auth-layout {
  background:
    radial-gradient(ellipse 62% 65% at 10% 12%, #d8eaff, transparent 80%),
    radial-gradient(ellipse 55% 65% at 94% 85%, #e7edff, transparent 80%),
    radial-gradient(ellipse 50% 45% at 80% 8%, #e7f7ff, transparent 85%), #fcfdff;
}

.page-content {
  width: 100%;
  max-width: 1280px;
  min-width: 0;
  margin-inline: auto;
  padding: clamp(16px, 4vw, 48px);
}
.page-content.workspace-content {
  max-width: 1720px;
  padding: clamp(10px, 1.5vh, 20px) clamp(12px, 3vw, 52px);
}
@media (min-width: 801px) {
  .page-content.workspace-content {
    display: grid;
    flex: none;
    height: calc(100dvh - var(--footer-height));
    min-height: 480px;
    box-sizing: border-box;
    grid-template-rows: minmax(0, 1fr);
  }
}
.page-content.home-content {
  padding: 0;
}
.auth-layout .page-content {
  display: flex;
  align-items: center;
  padding-block: clamp(28px, 5vh, 56px);
}
.auth-layout :deep(.global-header) {
  background: #ffffff66;
  border-bottom-color: #ffffff80;
}
.auth-layout :deep(.header-inner) {
  border-inline-color: transparent;
}
.auth-layout :deep(.navigation .ant-menu) {
  background: transparent;
}
.auth-layout :deep(.global-footer) {
  position: static;
  background: transparent;
  border-top-color: transparent;
}
.basic-layout.auth-layout {
  padding-bottom: 0;
}
@media (max-width: 480px) {
  .auth-layout .page-content {
    padding: 24px 16px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .auth-layout :deep(.ant-input),
  .auth-layout :deep(.ant-input-affix-wrapper),
  .auth-layout :deep(.ant-btn) {
    transition: none;
  }
}
</style>
