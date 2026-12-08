<script setup lang="ts">
import { reactive, ref } from 'vue'
import AuthLayout from '@/components/AuthLayout.vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { userLogin } from '@/api/userController'
import { useLoginStore } from '@/stores/LoginUserStore'

const router = useRouter()
const route = useRoute()
const loginStore = useLoginStore()
const form = reactive({ userAccount: '', userPassword: '' })
const submitting = ref(false)

async function submitLogin() {
  if (submitting.value) return
  submitting.value = true

  try {
    const { data } = await userLogin({
      userAccount: form.userAccount.trim(),
      userPassword: form.userPassword,
    })
    if (data.code !== 0 || !data.data?.id) {
      message.error(data.message || '登录失败，请检查账号和密码')
      return
    }

    loginStore.setLoginUser(data.data)
    message.success('登录成功')
  } catch {
    message.error('登录请求失败，请稍后重试')
    return
  } finally {
    submitting.value = false
  }

  const redirect = route.query.redirect
  await router.replace(
    typeof redirect === 'string' &&
      redirect.startsWith('/') &&
      !redirect.startsWith('//') &&
      !redirect.startsWith('/user/login')
      ? redirect
      : '/',
  )
}
</script>

<template>
  <AuthLayout title="欢迎回来" description="登录 TraceMemo，查看项目记忆与原文依据。">
    <a-form :model="form" layout="vertical" @finish="submitLogin">
      <a-form-item
        label="账号"
        name="userAccount"
        :rules="[
          { required: true, whitespace: true, message: '请输入账号' },
          { min: 2, message: '账号长度不能小于2位' },
        ]"
      >
        <a-input
          v-model:value="form.userAccount"
          autocomplete="username"
          placeholder="请输入账号"
        />
      </a-form-item>
      <a-form-item
        label="密码"
        name="userPassword"
        :rules="[
          { required: true, message: '请输入密码' },
          { min: 8, message: '密码长度不能小于8位' },
        ]"
      >
        <a-input-password
          v-model:value="form.userPassword"
          autocomplete="current-password"
          placeholder="请输入密码"
        />
      </a-form-item>
      <a-button type="primary" html-type="submit" :loading="submitting" block>{{
        submitting ? '正在登录…' : '登录'
      }}</a-button>
      <div class="tips">
        还没有账号？
        <router-link to="/user/register">创建账号</router-link>
      </div>
    </a-form>
  </AuthLayout>
</template>
