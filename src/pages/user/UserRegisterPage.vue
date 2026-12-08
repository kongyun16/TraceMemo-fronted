<script setup lang="ts">
import { reactive, ref } from 'vue'
import AuthLayout from '@/components/AuthLayout.vue'
import { RouterLink, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { userRegister } from '@/api/userController'

const router = useRouter()
const form = reactive({ userAccount: '', userPassword: '', checkPassword: '' })
const submitting = ref(false)

async function validateCheckPassword(_rule: unknown, value: string) {
  if (value && value !== form.userPassword) {
    throw new Error('两次输入的密码不一致')
  }
}

async function submitRegister() {
  if (submitting.value) return
  submitting.value = true

  try {
    const { data } = await userRegister({
      userAccount: form.userAccount.trim(),
      userPassword: form.userPassword,
      checkPassword: form.checkPassword,
    })
    if (data.code !== 0 || data.data == null) {
      message.error(data.message || '注册失败，请稍后重试')
      return
    }
    message.success('注册成功，请登录')
  } catch {
    message.error('注册请求失败，请稍后重试')
    return
  } finally {
    submitting.value = false
  }

  await router.replace({ name: '用户登录' })
}
</script>

<template>
  <AuthLayout title="从一个想法开始" description="创建 TraceMemo 账号，把灵感写成现实。">
    <a-form :model="form" layout="vertical" @finish="submitRegister">
      <a-form-item
        label="账号"
        name="userAccount"
        extra="至少 2 个字符"
        :rules="[
          { required: true, whitespace: true, message: '请输入账号' },
          { min: 2, transform: (value: string) => value?.trim(), message: '账号长度不能小于2位' },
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
        extra="至少 8 个字符"
        :rules="[
          { required: true, whitespace: true, message: '请输入密码' },
          { min: 8, message: '密码长度不能小于8位' },
        ]"
      >
        <a-input-password
          v-model:value="form.userPassword"
          autocomplete="new-password"
          placeholder="请输入密码"
        />
      </a-form-item>
      <a-form-item
        label="确认密码"
        name="checkPassword"
        :dependencies="['userPassword']"
        :rules="[
          { required: true, message: '请再次输入密码' },
          { validator: validateCheckPassword },
        ]"
      >
        <a-input-password
          v-model:value="form.checkPassword"
          autocomplete="new-password"
          placeholder="请再次输入密码"
        />
      </a-form-item>
      <a-button type="primary" html-type="submit" :loading="submitting" block>{{
        submitting ? '正在创建…' : '创建账号'
      }}</a-button>
      <div class="tips">
        已有账号？
        <RouterLink :to="{ name: '用户登录' }">去登录</RouterLink>
      </div>
    </a-form>
  </AuthLayout>
</template>
