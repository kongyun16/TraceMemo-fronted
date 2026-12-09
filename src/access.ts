import router from './router/router'
import { useLoginStore } from './stores/LoginUserStore'

// 本次应用启动时只恢复一次登录状态，后续导航复用 Store 中的用户信息。
let initialLoginRequest: Promise<void> | undefined

router.beforeEach(async (to) => {
  const loginUserStore = useLoginStore()
  initialLoginRequest ??= loginUserStore.fetchLoginUser().catch((error) => {
    console.warn('恢复登录状态失败', error)
  })
  await initialLoginRequest

  if (to.meta.requiresLogin && !loginUserStore.loginUser.id) {
    return { name: '用户登录', query: { redirect: to.fullPath } }
  }

  if (to.path === '/admin' || to.path.startsWith('/admin/')) {
    const loginUser = loginUserStore.loginUser
    if (!loginUser.id) {
      return { name: '用户登录', query: { redirect: to.fullPath } }
    }
    if (loginUser.userRole !== 'admin') {
      return { name: '无权限' }
    }
  }
})
