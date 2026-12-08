<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'
import { healthCheck } from '@/api/healthController'

const loading = ref(false)
const result = ref('')
const error = ref('')
async function checkConnection() {
  loading.value = true
  result.value = ''
  error.value = ''
  try {
    const response = await healthCheck()
    if (response.data.code !== 0 || response.data.data !== 'ok') throw new Error('服务返回内容不符合预期')
    result.value = '后端连接正常，健康接口返回 ok。'
  } catch (cause) {
    error.value = axios.isAxiosError(cause)
      ? cause.message
      : cause instanceof Error
        ? cause.message
        : '连接失败'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section>
    <h1 class="page-heading">服务连接检查</h1>
    <p class="page-description">向后端发送健康检查请求，确认当前网站可以访问服务。</p>
    <a-card>
      <a-space direction="vertical" :size="20" style="width: 100%">
        <a-button type="primary" :loading="loading" @click="checkConnection">检查连接</a-button>
        <a-alert v-if="result" type="success" :message="result" show-icon />
        <a-alert v-if="error" type="error" message="连接失败" :description="error" show-icon />
      </a-space>
    </a-card>
  </section>
</template>
