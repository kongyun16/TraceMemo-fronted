<script setup lang="ts">
import { nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { SendOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons-vue'
import { getProject } from '@/api/projectController'
import { apiResult, reportError } from '@/utils/apiResult'
import { readPostSse } from '@/utils/postSse'
import {
  createChat,
  getChat,
  listChats,
  listMessages,
  stopChat,
  type ChatMessage,
  type ChatSession,
  type ChatSource,
  type SourceSnapshot,
} from '@/services/projectChat'
const route = useRoute()
const router = useRouter()
const projectId = Number(route.params.id)
const project = ref<API.ProjectVO>()
const sessions = ref<ChatSession[]>([])
const sessionId = ref<string>()
const messages = ref<ChatMessage[]>([])
const input = ref('')
const loading = ref(false)
const sending = ref(false)
const statusText = ref('')
const sourceOpen = ref(false)
const source = ref<ChatSource>()
const feed = ref<HTMLElement>()
const hasOlder = ref(false)
let controller: AbortController | undefined
let sequence = 0
function sources(message: ChatMessage): ChatSource[] {
  try {
    return JSON.parse(message.sourcesJson || '[]')
  } catch {
    return []
  }
}
function showSource(item: ChatSource) {
  source.value = item
  sourceOpen.value = true
}
function snapshot(): SourceSnapshot | undefined {
  try {
    return source.value ? JSON.parse(source.value.sourceSnapshot) : undefined
  } catch {
    return undefined
  }
}
async function scroll() {
  await nextTick()
  feed.value?.scrollTo({ top: feed.value.scrollHeight, behavior: 'smooth' })
}
async function refreshSessions() {
  sessions.value = await listChats(projectId)
}
async function loadSession(id: string) {
  const token = ++sequence
  loading.value = true
  try {
    const session = await getChat(id)
    if (session.projectId !== projectId) throw new Error('会话不属于当前项目')
    const rows = await listMessages(id)
    if (token !== sequence) return
    sessionId.value = id
    messages.value = rows
    hasOlder.value = rows.length === 50
    if (session.activeRun) statusText.value = '本会话有正在处理的回答，可刷新或停止'
    else statusText.value = ''
    await scroll()
  } catch (error) {
    reportError(error)
  } finally {
    if (token === sequence) loading.value = false
  }
}
async function choose(id: string) {
  if (sending.value) return
  sessionId.value = id
  await router.replace({ query: { sessionId: id } })
  await loadSession(id)
}
async function newSession() {
  if (sending.value) return
  sessionId.value = undefined
  messages.value = []
  input.value = ''
  statusText.value = ''
  await router.replace({ query: {} })
}
async function older() {
  if (!sessionId.value || loading.value) return
  loading.value = true
  try {
    const rows = await listMessages(sessionId.value, messages.value[0]?.id)
    messages.value = [...rows, ...messages.value]
    hasOlder.value = rows.length === 50
  } catch (error) {
    reportError(error)
  } finally {
    loading.value = false
  }
}
async function send() {
  const question = input.value.trim()
  if (!question || sending.value) return
  sending.value = true
  try {
    if (!sessionId.value) {
      const session = await createChat(projectId, question)
      sessionId.value = session.id
      await router.replace({ query: { sessionId: session.id } })
    }
    const id = sessionId.value
    input.value = ''
    controller = new AbortController()
    statusText.value = '正在连接项目助手'
    messages.value.push({
      id: -Date.now(),
      sessionId: id,
      runId: '',
      role: 'USER',
      content: question,
      status: 'COMPLETED',
    })
    await scroll()
    await readPostSse(
      (import.meta.env.VITE_API_BASE_URL || '/api') + '/chat/send',
      { sessionId: id, message: question },
      controller.signal,
      (event, data) => {
        const payload = JSON.parse(data)
        if (event === 'status') statusText.value = payload.message
        if (event === 'delta') {
          let draft = messages.value.find((item) => item.runId === 'stream-' + id)
          if (!draft) {
            draft = {
              id: -Date.now() - 1,
              sessionId: id,
              runId: 'stream-' + id,
              role: 'ASSISTANT',
              content: '',
              status: 'RUNNING',
            }
            messages.value.push(draft)
            draft = messages.value[messages.value.length - 1]
          }
          if (draft) draft.content += payload.text
          statusText.value = ''
          void scroll()
        }
        if (event === 'reset') {
          messages.value = messages.value.filter((item) => item.runId !== 'stream-' + id)
        }
        if (event === 'answer') {
          messages.value = messages.value.filter((item) => item.runId !== 'stream-' + id)
          messages.value.push(payload)
          statusText.value = ''
          void scroll()
        }
        if (event === 'business-error') throw new Error(payload.message || '回答失败')
      },
    )
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) {
      reportError(error)
      input.value = question
    }
  } finally {
    sending.value = false
    statusText.value = ''
    if (sessionId.value) {
      await loadSession(sessionId.value)
      await refreshSessions()
    }
  }
}
async function stop() {
  if (!sessionId.value) return
  try {
    await stopChat(sessionId.value)
    controller?.abort()
    if (!sending.value) await loadSession(sessionId.value)
  } catch (error) {
    reportError(error)
  }
}
async function initialize() {
  try {
    project.value = apiResult((await getProject({ id: projectId })).data)
    await refreshSessions()
    const id = typeof route.query.sessionId === 'string' ? route.query.sessionId : undefined
    if (id) {
      await loadSession(id)
      const draft = sessionStorage.getItem('tracememo:chat-draft:' + id)
      if (draft) {
        sessionStorage.removeItem('tracememo:chat-draft:' + id)
        input.value = draft
        await send()
      }
    }
  } catch (error) {
    reportError(error)
  }
}
watch(
  () => route.query.sessionId,
  (id) => {
    if (typeof id === 'string' && id !== sessionId.value && !sending.value) void loadSession(id)
  },
)
onBeforeUnmount(() => {
  sequence++
  if (sending.value && sessionId.value) void stopChat(sessionId.value).catch(() => {})
  controller?.abort()
})
onMounted(initialize)
</script>
<template>
  <section class="chat-workspace">
    <aside class="sessions">
      <RouterLink :to="'/projects/' + projectId"
        >← {{ project?.projectName || '项目详情' }}</RouterLink
      >
      <a-button block :disabled="sending" class="new-chat" @click="newSession"
        ><PlusOutlined /> 新建对话</a-button
      >
      <h2>项目会话</h2>
      <button
        v-for="session in sessions"
        :key="session.id"
        class="session"
        :class="{ active: sessionId === session.id }"
        :disabled="sending"
        @click="choose(session.id)"
      >
        {{ session.title }}
      </button>
      <a-empty v-if="!sessions.length" description="暂无历史对话" />
    </aside>
    <div class="conversation">
      <header>
        <div>
          <h1>项目记忆助手</h1>
          <span>{{ project?.projectName }} · 仅依据当前有效记忆回答</span>
        </div>
        <a-button v-if="sessionId" :disabled="sending" @click="loadSession(sessionId)"
          >刷新消息</a-button
        >
      </header>
      <div ref="feed" class="feed" aria-live="polite" :aria-busy="sending">
        <a-button v-if="hasOlder" type="link" :loading="loading" @click="older"
          >加载更早消息</a-button
        >
        <div v-if="!messages.length" class="empty">
          <h2>从一个项目问题开始</h2>
          <p>可以询问交付日期、负责人或客户偏好。回答附上确认时的原文依据。</p>
          <button @click="input = '当前项目有哪些已确认的交付日期？'">
            当前项目有哪些已确认的交付日期？
          </button>
        </div>
        <article
          v-for="message in messages"
          :key="message.id"
          class="message"
          :class="message.role.toLowerCase()"
        >
          <span class="speaker">{{ message.role === 'USER' ? '你' : '项目助手' }}</span>
          <div class="bubble">
            <p>{{ message.content || (message.status === 'RUNNING' ? '正在处理…' : '') }}</p>
            <small v-if="message.status === 'FAILED' || message.status === 'STOPPED'">{{
              message.status === 'FAILED' ? '本轮回答失败' : '已停止'
            }}</small>
            <div v-if="sources(message).length" class="sources">
              <button v-for="item in sources(message)" :key="item.id" @click="showSource(item)">
                {{ item.subject }} · {{ item.attribute }} · 查看依据</button
              ><small>来源为本次回答时的确认版本，最新状态以重新提问为准。</small>
            </div>
          </div>
        </article>
        <p v-if="statusText" class="status">{{ statusText }}</p>
      </div>
      <footer>
        <a-textarea
          v-model:value="input"
          :disabled="sending"
          :maxlength="4000"
          :auto-size="{ minRows: 2, maxRows: 6 }"
          placeholder="询问当前项目已确认的信息…"
          aria-label="项目问题"
          @keydown.ctrl.enter.prevent="send"
          @keydown.meta.enter.prevent="send"
        />
        <div class="send-row">
          <span>Ctrl / ⌘ + Enter 发送</span
          ><a-button v-if="sending || statusText" @click="stop"><StopOutlined /> 停止回答</a-button
          ><a-button v-else type="primary" :disabled="!input.trim() || loading" @click="send"
            ><SendOutlined /> 发送</a-button
          >
        </div>
      </footer>
    </div>
    <a-drawer v-model:open="sourceOpen" title="回答依据" width="min(780px,100vw)">
      <template v-if="source"
        ><h2>{{ source.subject }} · {{ source.attribute }}</h2>
        <p>{{ source.value }}</p>
        <a-tag color="blue">确认版本 {{ source.version }}</a-tag>
        <h3>{{ snapshot()?.title }}</h3>
        <article
          v-for="paragraph in snapshot()?.paragraphs"
          :key="paragraph.id"
          class="source-paragraph"
        >
          <small>第{{ paragraph.paragraphNumber }}段</small>
          <p>{{ paragraph.content }}</p>
        </article></template
      >
    </a-drawer>
  </section>
</template>
<style scoped>
.chat-workspace {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  height: calc(100dvh - 180px);
  min-height: 580px;
  border: 1px solid #e1e8f2;
  border-radius: 18px;
  background: #fff;
  overflow: hidden;
}
.sessions {
  padding: 22px 16px;
  background: #f7f9fd;
  border-right: 1px solid #e5ebf3;
  overflow: auto;
}
.sessions > a {
  font-size: 13px;
}
.new-chat {
  margin: 24px 0;
}
.sessions h2 {
  font-size: 12px;
  color: #7b8a9f;
  font-weight: 500;
}
.session {
  display: block;
  width: 100%;
  text-align: left;
  border: 0;
  border-radius: 9px;
  background: transparent;
  padding: 13px;
  color: #53667f;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.session.active {
  background: #e7effa;
  color: #215ba3;
}
.session:hover {
  background: #edf2f9;
}
.conversation {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}
header {
  padding: 20px 26px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #edf1f7;
  gap: 12px;
}
h1 {
  font-size: 18px;
  margin: 0 0 5px;
}
header span {
  font-size: 12px;
  color: #75859a;
}
.feed {
  flex: 1;
  overflow: auto;
  padding: 28px;
  min-height: 0;
}
.empty {
  max-width: 500px;
  margin: 70px auto;
  text-align: center;
  color: #657891;
}
.empty h2 {
  color: #263e5e;
  font-size: 24px;
}
.empty p {
  line-height: 1.9;
}
.empty button {
  border: 1px solid #dce6f2;
  background: #f7faff;
  border-radius: 10px;
  padding: 12px;
  color: #46658c;
  cursor: pointer;
}
.message {
  margin: 0 0 24px;
  max-width: 85%;
}
.message.user {
  margin-left: auto;
}
.speaker {
  display: block;
  font-size: 12px;
  color: #7d8da1;
  margin-bottom: 8px;
}
.user .speaker {
  text-align: right;
}
.bubble {
  border: 1px solid #e3eaf4;
  border-radius: 14px;
  padding: 16px 20px;
  overflow-wrap: anywhere;
}
.bubble p {
  white-space: pre-wrap;
  line-height: 1.9;
  margin: 0;
}
.user .bubble {
  background: #eef5ff;
  border-color: #dfebfa;
}
.sources {
  border-top: 1px solid #e6edf5;
  margin-top: 16px;
  padding-top: 12px;
}
.sources button {
  display: block;
  border: 0;
  background: transparent;
  color: #2165b3;
  text-align: left;
  padding: 5px 0;
  cursor: pointer;
}
.sources small {
  display: block;
  font-size: 11px;
  color: #8996a8;
  margin-top: 10px;
}
.status {
  color: #70849e;
  font-size: 13px;
}
footer {
  padding: 18px 24px;
  border-top: 1px solid #edf1f7;
}
.send-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}
.send-row > span {
  font-size: 11px;
  color: #8a97a9;
}
.source-paragraph {
  padding: 18px 0;
  border-bottom: 1px solid #e6edf5;
}
.source-paragraph p {
  white-space: pre-wrap;
  line-height: 1.9;
}
@media (max-width: 760px) {
  .chat-workspace {
    grid-template-columns: 1fr;
    height: auto;
    min-height: calc(100dvh - 180px);
  }
  .sessions {
    border-right: 0;
    border-bottom: 1px solid #e5ebf3;
    max-height: 190px;
  }
  .sessions h2 {
    display: none;
  }
  .new-chat {
    margin: 12px 0;
  }
  .conversation {
    height: 72dvh;
    min-height: 480px;
  }
  .feed {
    padding: 18px;
  }
  .message {
    max-width: 95%;
  }
  header {
    padding: 16px;
  }
  footer {
    padding: 14px;
  }
}
</style>
