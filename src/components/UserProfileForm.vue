<script setup lang="ts">
import { reactive } from 'vue'
import type { UserProfile } from '@/types/user'

const props = defineProps<{
  user: API.UserVO
  saving: boolean
  admin?: boolean
}>()
const emit = defineEmits<{ save: [values: UserProfile & { userRole?: string }] }>()

// 父组件在切换编辑对象时重新挂载表单，避免修改列表中的原始记录。
const form = reactive({
  userName: props.user.userName ?? '',
  userAvatar: props.user.userAvatar ?? '',
  userProfile: props.user.userProfile ?? '',
  userRole: props.user.userRole,
})

async function validateAvatar(_rule: unknown, value: string) {
  if (!value?.trim()) return
  try {
    const url = new URL(value.trim())
    if (url.protocol === 'http:' || url.protocol === 'https:') return
  } catch {
    // 统一由表单显示错误。
  }
  throw new Error('请输入完整的 HTTP 或 HTTPS 图片地址')
}

function submit() {
  emit('save', {
    userName: form.userName.trim(),
    userAvatar: form.userAvatar.trim(),
    userProfile: form.userProfile,
    ...(props.admin ? { userRole: form.userRole } : {}),
  })
}
</script>

<template>
  <a-form :model="form" layout="vertical" :disabled="saving" @finish="submit">
    <a-form-item label="账号">
      <a-input :value="user.userAccount" disabled />
    </a-form-item>
    <a-form-item
      label="昵称"
      name="userName"
      :rules="[
        { required: true, whitespace: true, message: '请输入昵称' },
        { max: 256, message: '昵称不能超过256个字符' },
      ]"
    >
      <a-input v-model:value="form.userName" :maxlength="256" />
    </a-form-item>
    <a-form-item
      label="头像图片地址"
      name="userAvatar"
      :rules="[{ max: 1024, message: '头像地址不能超过1024个字符' }, { validator: validateAvatar }]"
    >
      <a-input v-model:value="form.userAvatar" placeholder="https://…" allow-clear />
    </a-form-item>
    <a-form-item
      label="个人简介"
      name="userProfile"
      :rules="[{ max: 512, message: '简介不能超过512个字符' }]"
    >
      <a-textarea v-model:value="form.userProfile" :maxlength="512" :rows="3" show-count />
    </a-form-item>
    <a-form-item
      v-if="admin"
      label="用户角色"
      name="userRole"
      :rules="[{ required: true, message: '请选择用户角色' }]"
    >
      <a-select
        v-model:value="form.userRole"
        :options="[
          { label: '普通用户', value: 'user' },
          { label: '管理员', value: 'admin' },
        ]"
      />
    </a-form-item>
    <a-button type="primary" html-type="submit" :loading="saving">保存修改</a-button>
  </a-form>
</template>
