import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/projects/:id/chat',
      name: '项目对话',
      component: () => import('@/pages/project/ProjectChatPage.vue'),
      meta: { title: '项目对话', requiresLogin: true },
    },

    {
      path: '/projects/:id/audit',
      name: '候选事实审核',
      component: () => import('@/pages/project/DocumentExtractionPage.vue'),
      meta: { title: '候选事实审核', requiresLogin: true },
    },

    {
      path: '/projects/:id/documents',
      name: '项目资料',
      component: () => import('@/pages/project/DocumentManagePage.vue'),
      meta: { title: '项目资料', requiresLogin: true },
    },

    {
      path: '/projects',
      name: '我的项目',
      component: () => import('@/pages/project/ProjectListPage.vue'),
      meta: { title: '我的项目', requiresLogin: true },
    },
    {
      path: '/projects/:id',
      name: '项目详情',
      component: () => import('@/pages/project/ProjectDetailPage.vue'),
      meta: { title: '项目详情', requiresLogin: true },
    },

    {
      path: '/user/login',
      name: '用户登录',
      component: () => import('@/pages/user/UserLoginPage.vue'),
      meta: { title: '登录' },
    },
    {
      path: '/user/register',
      name: '用户注册',
      component: () => import('@/pages/user/UserRegisterPage.vue'),
      meta: { title: '注册' },
    },
    {
      path: '/user/profile',
      name: '个人中心',
      component: () => import('@/pages/user/UserProfilePage.vue'),
      meta: { title: '个人中心', requiresLogin: true },
    },
    {
      path: '/admin/userManage',
      name: '用户管理',
      component: () => import('@/pages/admin/UserManagePage.vue'),
      meta: { title: '用户管理', requiresLogin: true },
    },
    {
      path: '/403',
      name: '无权限',
      component: () => import('@/pages/ForbiddenPage.vue'),
      meta: { title: '无权限' },
    },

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
