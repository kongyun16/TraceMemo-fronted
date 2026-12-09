<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { SendOutlined, MessageOutlined, ArrowRightOutlined } from '@ant-design/icons-vue'
import { listMyProjects } from '@/api/projectController'
import { apiResult, reportError } from '@/utils/apiResult'
import { useLoginStore } from '@/stores/LoginUserStore'
import { createChat, listChats, type ChatSession } from '@/services/projectChat'
const router = useRouter()
const store = useLoginStore()
const projects = ref<API.ProjectVO[]>([])
const projectId = ref<number>()
const question = ref('')
const sessions = ref<ChatSession[]>([])
const sending = ref(false)
const loading = ref(false)
async function load() {
  if (!store.loginUser.id) return
  loading.value = true
  try {
    projects.value = apiResult((await listMyProjects()).data)
    const remembered = Number(localStorage.getItem('tracememo:last-project:' + store.loginUser.id))
    projectId.value =
      projects.value.find((project) => project.id === remembered)?.id ?? projects.value[0]?.id
    sessions.value = (await listChats()).slice(0, 3)
  } catch (error) {
    reportError(error)
  } finally {
    loading.value = false
  }
}
async function send() {
  if (!store.loginUser.id) {
    await router.push({ name: '用户登录', query: { redirect: '/' } })
    return
  }
  if (!projectId.value || !question.value.trim() || sending.value) return
  sending.value = true
  try {
    const session = await createChat(projectId.value, question.value.trim())
    sessionStorage.setItem('tracememo:chat-draft:' + session.id, question.value.trim())
    await router.push({
      name: '项目对话',
      params: { id: projectId.value },
      query: { sessionId: session.id },
    })
  } catch (error) {
    reportError(error)
  } finally {
    sending.value = false
  }
}
watch(projectId, (value) => {
  if (value && store.loginUser.id)
    localStorage.setItem('tracememo:last-project:' + store.loginUser.id, String(value))
})
watch(() => store.loginUser.id, load)
onMounted(load)
</script>
<template>
  <section class="chat-entry" aria-label="项目记忆问答">
    <div class="composer">
      <div class="composer-top">
        <a-select
          v-if="store.loginUser.id"
          v-model:value="projectId"
          :loading="loading"
          placeholder="选择项目"
          :options="projects.map((project) => ({ value: project.id, label: project.projectName }))"
          show-search
          option-filter-prop="label"
          style="min-width: 200px; max-width: 100%"
        /><span v-else class="scope"><MessageOutlined /> 项目记忆问答</span
        ><span class="scope">基于已确认记忆</span>
      </div>
      <a-textarea
        v-model:value="question"
        :maxlength="4000"
        :auto-size="{ minRows: 3, maxRows: 7 }"
        :bordered="false"
        placeholder="询问项目已确认的信息，例如：部署功能什么时候交付？"
        aria-label="项目问题"
        @keydown.ctrl.enter.prevent="send"
        @keydown.meta.enter.prevent="send"
      />
      <div class="composer-bottom">
        <span>Ctrl / ⌘ + Enter 发送</span
        ><a-button
          class="send-button"
          type="primary"
          :loading="sending"
          :disabled="!!store.loginUser.id && (!projectId || !question.trim())"
          @click="send"
          ><template #icon><SendOutlined /></template
          >{{ store.loginUser.id ? '开始对话' : '登录后提问' }}</a-button
        >
      </div>
    </div>
    <p v-if="store.loginUser.id && !loading && !projects.length" class="no-project">
      还没有可访问的项目，<RouterLink :to="{ name: '我的项目' }">先创建项目</RouterLink>。
    </p>
    <div v-if="sessions.length" class="recent">
      <h2>最近对话</h2>
      <RouterLink
        v-for="session in sessions"
        :key="session.id"
        :to="{
          name: '项目对话',
          params: { id: session.projectId },
          query: { sessionId: session.id },
        }"
        class="recent-item"
        ><MessageOutlined /><span>{{ session.title }}</span
        ><ArrowRightOutlined
      /></RouterLink>
    </div>
  </section>
</template>
<style scoped>
.chat-entry {
  max-width: 850px;
  margin: 38px auto 0;
  text-align: left;
}
.composer {
  padding: 20px;
  border: 1px solid #d8e3f1;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 12px 42px #2447780b;
}
.composer:focus-within {
  border-color: #98b7df;
  box-shadow: 0 12px 42px #24477812;
}
.composer-top,
.composer-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.composer-top {
  margin-bottom: 16px;
}
.scope,
.composer-bottom > span {
  font-size: 12px;
  color: #7a899d;
}
.composer-bottom {
  margin-top: 14px;
}
.send-button {
  border-radius: 10px;
}
.recent {
  margin-top: 24px;
}
.recent h2 {
  font-size: 13px;
  color: #7a899d;
  font-weight: 500;
}
.recent-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #edf1f7;
  color: #536984;
}
.recent-item span:nth-child(2) {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.no-project {
  color: #64748b;
  font-size: 13px;
}
@media (max-width: 600px) {
  .composer {
    padding: 16px;
  }
  .composer-top {
    align-items: flex-start;
    flex-direction: column;
  }
  .composer-bottom > span {
    font-size: 10px;
  }
}
</style>
