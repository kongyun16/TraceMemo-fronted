<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <section>
    <h1 class="page-heading">让每一次回答，都有据可查。</h1>
    <p class="page-description">
      汇集项目资料，核对关键事实，追溯每一次变更。项目记忆由团队共同维护，让新会话也能找到已确认的依据。
    </p>
    <RouterLink to="/system/health"
      ><a-button type="primary" size="large">检查服务连接</a-button></RouterLink
    >
    <div class="feature-grid">
      <a-card
        ><h2>项目资料</h2>
        <p>保存会议纪要和客户确认记录，为项目事实保留原文依据。</p></a-card
      >
      <a-card
        ><h2>审核与纠错</h2>
        <p>对照候选值与已确认值，记录每一次确认、更正和撤销。</p></a-card
      >
      <a-card
        ><h2>记忆追溯</h2>
        <p>从回答回到来源段落，查看一项事实的历次变更。</p></a-card
      >
    </div>
  </section>
</template>
