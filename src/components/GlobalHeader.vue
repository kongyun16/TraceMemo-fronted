<script setup lang="ts">
import { computed, ref } from 'vue'
import { message } from 'ant-design-vue'
import { userLogout } from '@/api/userController'
import { RouterLink, useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
const logo = '/logo-tm.svg'
import { useLoginStore } from '@/stores/LoginUserStore'

const props = defineProps<{
  menuItems: { key: string; label: string; to: RouteLocationRaw }[]
}>()

const route = useRoute()
const router = useRouter()

const selectedKeys = computed(() =>
  props.menuItems
    .filter(
      ({ to }) =>
        route.path === router.resolve(to).path ||
        (router.resolve(to).path !== '/' && route.path.startsWith(router.resolve(to).path + '/')),
    )
    .map(({ key }) => key),
)

const loginUserStore = useLoginStore()
const displayName = computed(() => loginUserStore.loginUser.userName?.trim() || '用户')
const loggingOut = ref(false)

async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    const { data } = await userLogout()
    if (data.code !== 0 || data.data !== true) {
      message.error(data.message || '退出登录失败，请重试')
      return
    }
    loginUserStore.setLoginUser({})
    message.success('已退出登录')
  } catch {
    message.error('退出登录请求失败，请稍后重试')
    return
  } finally {
    loggingOut.value = false
  }
  await router.replace({ name: '用户登录' })
}
</script>

<template>
  <a-layout-header class="global-header">
    <div class="header-inner">
      <RouterLink class="brand" :to="{ name: 'home' }">
        <img :src="logo" alt="" width="34" height="34" />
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
      <div class="user-area">
        <span class="brand-note" aria-hidden="true">MAKE SOMETHING YOURS</span>
        <a-dropdown v-if="loginUserStore.loginUser.id" :trigger="['hover', 'click']">
          <button class="user-trigger" type="button" aria-label="用户菜单" aria-haspopup="menu">
            <a-space>
              <a-avatar :src="loginUserStore.loginUser.userAvatar">
                {{ displayName.slice(0, 1) }}
              </a-avatar>
              <span>{{ displayName }}</span>
            </a-space>
          </button>
          <template #overlay>
            <a-menu>
              <a-menu-item key="profile" @click="router.push({ name: '个人中心' })">
                个人中心
              </a-menu-item>
              <a-menu-item key="logout" :disabled="loggingOut" @click="logout">
                {{ loggingOut ? '正在退出…' : '退出登录' }}
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>
        <a-button v-else type="primary" @click="router.push({ name: '用户登录' })"> 登录 </a-button>
      </div>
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
