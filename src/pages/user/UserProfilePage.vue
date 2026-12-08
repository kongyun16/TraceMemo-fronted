<script setup lang="ts">
import { ref } from 'vue'
import { message } from 'ant-design-vue'
import UserProfileForm from '@/components/UserProfileForm.vue'
import { updateMyUser } from '@/api/userController'
import type { UserProfile } from '@/types/user'
import { useLoginStore } from '@/stores/LoginUserStore'

const loginStore = useLoginStore()
const saving = ref(false)

async function saveProfile(values: UserProfile) {
  if (saving.value) return
  saving.value = true
  try {
    const { data } = await updateMyUser(values)
    if (data.code !== 0 || data.data !== true) {
      message.error(data.message || '保存失败，请重试')
      return
    }
    loginStore.setLoginUser({ ...loginStore.loginUser, ...values })
    message.success('个人资料已保存')
  } catch {
    message.error('保存请求失败，请稍后重试')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <a-card title="个人中心" class="profile-card">
    <UserProfileForm :user="loginStore.loginUser" :saving="saving" @save="saveProfile" />
  </a-card>
</template>

<style scoped>
.profile-card {
  max-width: 560px;
  margin-inline: auto;
}
</style>
