<script setup lang="ts">
import BasicLayout from '@/layouts/BasicLayout.vue'
import { healthCheck } from '@/api/healthController.ts'

healthCheck().then((res) => {
  console.log(res)
})

</script>
<template>
  <a-config-provider :theme="{ token: { colorPrimary: '#1677ff', borderRadius: 10 } }">
    <BasicLayout />
  </a-config-provider>
</template>
