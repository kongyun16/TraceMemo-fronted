<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { SendOutlined, MessageOutlined, FolderOutlined, SwapOutlined } from '@ant-design/icons-vue'
import { getProject } from '@/api/projectController'
import { apiResult, reportError } from '@/utils/apiResult'
import { useLoginStore } from '@/stores/LoginUserStore'
import { createChat } from '@/services/projectChat'
import request from '@/request'
const router = useRouter()
const store = useLoginStore()
const projects = ref<API.ProjectVO[]>([])
const projectId = ref<number>()
const selectedProject = ref<API.ProjectVO>()
const pickerOpen = ref(false)
const keyword = ref('')
const appliedKeyword = ref('')
const current = ref(1)
const pageSize = ref(8)
const total = ref(0)
const pickerLoading = ref(false)
const pickerFailed = ref(false)
let searchSequence = 0
const question = ref('')
const sending = ref(false)
const loading = ref(false)
async function loadProjects() {
  const sequence = ++searchSequence
  pickerLoading.value = true
  pickerFailed.value = false
  try {
    const response = await request<{
      code: number
      message: string
      data: { records: API.ProjectVO[]; totalRow: number }
    }>('/project/list/page', {
      method: 'POST',
      data: { projectName: appliedKeyword.value, pageNum: current.value, pageSize: pageSize.value },
    })
    const page = apiResult(response.data)
    if (sequence !== searchSequence) return
    projects.value = page.records
    total.value = page.totalRow
  } catch (error) {
    if (sequence === searchSequence) {
      pickerFailed.value = true
      reportError(error)
    }
  } finally {
    if (sequence === searchSequence) pickerLoading.value = false
  }
}
async function load() {
  if (!store.loginUser.id) {
    selectedProject.value = undefined
    projectId.value = undefined
    projects.value = []
    return
  }
  loading.value = true
  try {
    await loadProjects()
    const remembered = Number(localStorage.getItem('tracememo:last-project:' + store.loginUser.id))
    let project = projects.value.find((item) => item.id === remembered)
    if (!project && Number.isSafeInteger(remembered) && remembered > 0) {
      const response = await getProject({ id: remembered })
      if (response.data.code === 0) project = response.data.data
    }
    selectProject(project || projects.value[0])
  } catch (error) {
    reportError(error)
  } finally {
    loading.value = false
  }
}
function selectProject(project?: API.ProjectVO) {
  selectedProject.value = project
  projectId.value = project?.id
  pickerOpen.value = false
}
function openPicker() {
  pickerOpen.value = true
  void loadProjects()
}
function searchProjects() {
  appliedKeyword.value = keyword.value.trim()
  current.value = 1
  void loadProjects()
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
        <button
          v-if="store.loginUser.id"
          class="project-switch"
          :disabled="sending || loading"
          aria-label="切换项目"
          @click="openPicker"
        >
          <FolderOutlined /><span>{{ selectedProject?.projectName || '选择项目' }}</span
          ><SwapOutlined /></button
        ><span v-else class="scope"><MessageOutlined /> 项目记忆问答</span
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
    <p
      v-if="store.loginUser.id && !loading && !selectedProject && !pickerFailed"
      class="no-project"
    >
      还没有可访问的项目，<RouterLink :to="{ name: '我的项目' }">先创建项目</RouterLink>。
    </p>
    <a-modal v-model:open="pickerOpen" title="选择项目" :footer="null" :width="720">
      <a-form layout="inline" class="project-search">
        <a-form-item label="项目名称"
          ><a-input
            v-model:value="keyword"
            allow-clear
            placeholder="搜索你参与的项目"
            @press-enter="searchProjects"
            @change="!keyword.trim() && searchProjects()"
        /></a-form-item>
        <a-form-item><a-button type="primary" @click="searchProjects">搜索</a-button></a-form-item>
      </a-form>
      <a-spin :spinning="pickerLoading">
        <a-result v-if="pickerFailed" status="warning" title="项目加载失败"
          ><template #extra><a-button @click="loadProjects">重试</a-button></template></a-result
        >
        <div v-else-if="projects.length" class="project-options">
          <button
            v-for="project in projects"
            :key="project.id"
            class="project-option"
            :class="{ selected: project.id === projectId }"
            @click="selectProject(project)"
          >
            <div>
              <FolderOutlined /><strong>{{ project.projectName }}</strong>
            </div>
            <p>{{ project.description || '暂无项目简介' }}</p>
            <span>{{
              project.id === projectId
                ? '当前项目'
                : project.status === 'archived'
                  ? '已归档 · 可查询记忆'
                  : '进入项目对话'
            }}</span>
          </button>
        </div>
        <a-empty v-else description="暂无符合条件的项目" />
      </a-spin>
      <a-pagination
        v-if="total"
        v-model:current="current"
        :page-size="pageSize"
        :total="total"
        :show-size-changer="false"
        :show-total="(count: number) => '共 ' + count + ' 个项目'"
        style="margin-top: 20px; text-align: right"
        @change="loadProjects"
      />
      <RouterLink :to="{ name: '我的项目' }" class="manage-projects">前往我的项目</RouterLink>
    </a-modal>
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
.project-switch {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  max-width: min(420px, 100%);
  padding: 10px 14px;
  border: 1px solid #dce5f0;
  border-radius: 10px;
  background: #f8fafd;
  color: #425e82;
  cursor: pointer;
  font: inherit;
}
.project-switch:hover {
  border-color: #9ab6dc;
  background: #f1f6fd;
}
.project-switch:focus-visible,
.project-option:focus-visible {
  outline: 3px solid #9ab6dc;
  outline-offset: 3px;
}
.project-switch > span:nth-child(2) {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.project-search {
  gap: 12px;
  margin: 20px 0;
}
.project-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  max-height: 420px;
  overflow: auto;
  padding: 4px;
}
.project-option {
  padding: 18px;
  text-align: left;
  border: 1px solid #e1e8f1;
  border-radius: 12px;
  background: white;
  cursor: pointer;
  min-width: 0;
  font: inherit;
}
.project-option:hover {
  border-color: #9ab6dc;
  background: #f8fbff;
}
.project-option.selected {
  border-color: #8badde;
  background: #f0f6ff;
}
.project-option > div {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #29466a;
}
.project-option strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.project-option p {
  height: 38px;
  overflow: hidden;
  font-size: 12px;
  color: #7d8ca1;
  line-height: 1.6;
}
.project-option > span {
  font-size: 12px;
  color: #57779e;
}
.manage-projects {
  display: inline-block;
  margin-top: 20px;
}
@media (max-width: 520px) {
  .project-options {
    grid-template-columns: 1fr;
  }
  .project-search {
    display: flex;
    flex-direction: column;
  }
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
