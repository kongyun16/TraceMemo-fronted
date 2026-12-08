import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../pages/HomeView.vue'),
      meta: { title: '工作台' },
    },
    {
      path: '/system/health',
      name: 'health',
      component: () => import('../pages/HealthView.vue'),
      meta: { title: '连接检查' },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../pages/NotFoundView.vue'),
      meta: { title: '页面不存在' },
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
router.afterEach((to) => {
  document.title = to.meta.title ? String(to.meta.title) + ' · TraceMemo' : 'TraceMemo'
})
export default router
