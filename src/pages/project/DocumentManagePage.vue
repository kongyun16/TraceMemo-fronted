<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { message } from 'ant-design-vue'
import request from '@/request'
import { getProject } from '@/api/projectController'
import { apiResult, reportError } from '@/utils/apiResult'

interface SourceDocument {
  id: number
  title: string
  fileType: string
  status: 'READY' | 'FAILED'
  failureReason?: string
  createTime: string
}
interface SourceParagraph {
  id: number
  paragraphNumber: number
  content: string
}
const projectId = Number(useRoute().params.id)
const project = ref<API.ProjectVO>()
const documents = ref<SourceDocument[]>([])
const total = ref(0)
const current = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const appliedKeyword = ref('')
const loading = ref(false)
const busy = ref(false)
const failed = ref(false)
const importing = ref(false)
const viewing = ref(false)
const selected = ref<SourceDocument>()
const paragraphs = ref<SourceParagraph[]>([])
const title = ref('')
const text = ref('')
const file = ref<File>()
const mode = ref('file')
const canManage = computed(
  () => project.value?.status === 'active' && project.value?.projectRole === 'manager',
)
async function call<T>(url: string, options: object = {}) {
  return apiResult((await request<{ code: number; message: string; data: T }>(url, options)).data)
}
let version = 0
async function load() {
  const token = ++version
  loading.value = true
  failed.value = false
  try {
    const [detail, page] = await Promise.all([
      getProject({ id: projectId }),
      call<{ records: SourceDocument[]; totalRow: number }>('/document/list', {
        params: {
          projectId,
          keyword: appliedKeyword.value,
          pageNum: current.value,
          pageSize: pageSize.value,
        },
      }),
    ])
    if (token !== version) return
    project.value = apiResult(detail.data)
    documents.value = page.records
    total.value = page.totalRow
    const last = Math.max(1, Math.ceil(total.value / pageSize.value))
    if (current.value > last) current.value = last
  } catch (error) {
    if (token === version) {
      failed.value = true
      reportError(error)
    }
  } finally {
    if (token === version) loading.value = false
  }
}
function search() {
  appliedKeyword.value = keyword.value.trim()
  if (current.value !== 1) current.value = 1
  else void load()
}
watch(keyword, (value, previous) => {
  if (!value.trim() && previous.trim()) search()
})
watch([current, pageSize], () => {
  void load()
})
function chooseFile(event: Event) {
  file.value = (event.target as HTMLInputElement).files?.[0]
}
function startImport() {
  title.value = ''
  text.value = ''
  file.value = undefined
  importing.value = true
}
async function submit() {
  if (busy.value) return
  if (
    mode.value === 'file' &&
    (!file.value || file.value.size > 5 * 1024 * 1024 || !/\.(txt|docx)$/i.test(file.value.name))
  ) {
    message.warning('请选择5MB以内的TXT或DOCX文件')
    return
  }
  if (mode.value === 'text' && (!title.value.trim() || !text.value.trim())) {
    message.warning('请填写资料名称和正文')
    return
  }
  busy.value = true
  try {
    if (mode.value === 'file') {
      const data = new FormData()
      data.append('projectId', String(projectId))
      data.append('file', file.value!)
      await call('/document/upload', { method: 'POST', data })
    } else
      await call('/document/text', {
        method: 'POST',
        data: { projectId, title: title.value.trim(), text: text.value },
      })
    importing.value = false
    message.success('资料已导入，请查看解析状态')
    current.value = 1
    await load()
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}
async function view(document: SourceDocument) {
  busy.value = true
  try {
    const result = await call<SourceParagraph[]>('/document/paragraphs', {
      params: { id: document.id },
    })
    selected.value = document
    paragraphs.value = result
    viewing.value = true
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}
async function mutate(document: SourceDocument, action: 'retry' | 'delete') {
  if (busy.value) return
  busy.value = true
  try {
    await call('/document/' + action, { method: 'POST', data: { id: document.id } })
    message.success(action === 'delete' ? '资料已删除' : '重新解析已完成')
    await load()
  } catch (error) {
    reportError(error)
  } finally {
    busy.value = false
  }
}
onMounted(load)
</script>
<template>
  <section>
    <RouterLink :to="'/projects/' + projectId">← 项目详情</RouterLink>
    <div class="heading">
      <div>
        <h1>项目资料</h1>
        <p>{{ project?.projectName }}</p>
      </div>
      <a-button v-if="canManage" type="primary" @click="startImport">导入资料</a-button>
    </div>
    <a-alert
      v-if="project?.status === 'archived'"
      message="项目已归档，资料仅可查看。"
      show-icon
      style="margin-bottom: 20px"
    />
    <a-form layout="inline" class="filters">
      <a-form-item label="资料名称"
        ><a-input v-model:value="keyword" allow-clear @press-enter="search"
      /></a-form-item>
      <a-form-item><a-button type="primary" @click="search">搜索</a-button></a-form-item>
    </a-form>
    <a-result v-if="failed" status="warning" title="资料加载失败"
      ><template #extra><a-button @click="load">重试</a-button></template></a-result
    >
    <a-table
      v-else
      :data-source="documents"
      :loading="loading"
      row-key="id"
      :scroll="{ x: 720 }"
      :pagination="{
        current,
        pageSize,
        total,
        showSizeChanger: true,
        showTotal: (count: number) => '共 ' + count + ' 份资料',
        onChange: (page: number, size: number) => {
          current = page
          pageSize = size
        },
      }"
    >
      <a-table-column title="资料名称" data-index="title" />
      <a-table-column title="格式" data-index="fileType" />
      <a-table-column title="解析状态"
        ><template #default="{ record }"
          ><a-tag :color="record.status === 'READY' ? 'green' : 'red'">{{
            record.status === 'READY' ? '解析成功' : '解析失败'
          }}</a-tag>
          <p v-if="record.failureReason">{{ record.failureReason }}</p></template
        ></a-table-column
      >
      <a-table-column title="导入时间" data-index="createTime" />
      <a-table-column title="操作"
        ><template #default="{ record }"
          ><a-space>
            <a-button type="link" :disabled="busy" @click="view(record)">查看原文</a-button>
            <RouterLink
              v-if="record.status === 'READY'"
              :to="{
                name: '候选事实审核',
                params: { id: projectId },
                query: { documentId: record.id },
              }"
            >
              <a-button type="link">{{ canManage ? '提取候选' : '查看候选' }}</a-button>
            </RouterLink>
            <a-button
              v-if="canManage && record.status === 'FAILED'"
              type="link"
              :disabled="busy"
              @click="mutate(record, 'retry')"
              >重新解析</a-button
            >
            <a-popconfirm
              v-if="canManage"
              title="删除资料及其原文段落？"
              ok-text="确认"
              cancel-text="取消"
              @confirm="mutate(record, 'delete')"
              ><a-button type="link" danger :disabled="busy">删除</a-button></a-popconfirm
            >
          </a-space></template
        ></a-table-column
      >
    </a-table>
    <a-modal
      v-model:open="importing"
      title="导入项目资料"
      :confirm-loading="busy"
      :closable="!busy"
      :mask-closable="!busy"
      :keyboard="!busy"
      ok-text="导入"
      cancel-text="取消"
      :cancel-button-props="{ disabled: busy }"
      @ok="submit"
    >
      <a-tabs v-model:active-key="mode"
        ><a-tab-pane key="file" tab="上传文件"
          ><p>支持5MB以内的TXT（UTF-8）和DOCX文件。</p>
          <input
            :key="String(importing)"
            type="file"
            accept=".txt,.docx"
            @change="chooseFile" /></a-tab-pane
        ><a-tab-pane key="text" tab="粘贴文本"
          ><a-form layout="vertical"
            ><a-form-item label="资料名称"
              ><a-input v-model:value="title" :maxlength="200" /></a-form-item
            ><a-form-item label="正文"
              ><a-textarea v-model:value="text" :rows="10" /></a-form-item></a-form></a-tab-pane
      ></a-tabs>
    </a-modal>
    <a-drawer v-model:open="viewing" :title="selected?.title" width="min(800px, 100vw)">
      <a-alert
        v-if="selected?.status === 'FAILED'"
        :message="selected.failureReason"
        type="error"
      />
      <a-empty v-else-if="!paragraphs.length" description="暂无正文" />
      <article
        v-for="paragraph in paragraphs"
        :id="'paragraph-' + paragraph.paragraphNumber"
        :key="paragraph.id"
        class="paragraph"
      >
        <a :href="'#paragraph-' + paragraph.paragraphNumber"
          >第 {{ paragraph.paragraphNumber }} 段</a
        >
        <p>{{ paragraph.content }}</p>
      </article>
    </a-drawer>
  </section>
</template>
<style scoped>
.heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  margin: 24px 0;
}
h1 {
  font-size: 28px;
  margin: 0 0 8px;
}
.heading p {
  color: #64748b;
}
.filters {
  margin-bottom: 24px;
  gap: 16px;
}
.paragraph {
  padding: 16px 0;
  border-bottom: 1px solid #e8edf5;
}
.paragraph p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.9;
}
</style>
