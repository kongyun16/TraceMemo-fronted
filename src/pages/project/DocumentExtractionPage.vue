<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import request from '@/request'
import { apiResult, reportError } from '@/utils/apiResult'
import { getProject } from '@/api/projectController'

interface Evidence {
  paragraphId: number
  quote: string
}
interface Candidate {
  factType: string
  subject: string
  attribute: string
  value: string
  nature: string
  evidence: Evidence[]
}
interface Extraction {
  status: 'RUNNING' | 'READY' | 'FAILED'
  failureReason?: string
  result?: { candidates: Candidate[]; warnings: string[] }
}
interface Document {
  id: number
  title: string
  status: string
}
interface Paragraph {
  id: number
  paragraphNumber: number
  content: string
}
const router = useRouter()
const route = useRoute()
const projectId = Number(route.params.id)
const documents = ref<Document[]>([])
const totalDocuments = ref(0)
const documentPage = ref(1)
const documentPageSize = ref(10)
const pickerOpen = ref(false)
const documentKeyword = ref('')
const appliedDocumentKeyword = ref('')
const documentsLoading = ref(false)
const selectedDocument = ref<Document>()
let documentSequence = 0
const documentId = ref<number>()
const extraction = ref<Extraction | null>(null)
const paragraphs = ref<Paragraph[]>([])
const loading = ref(false)
const extracting = ref(false)
const selected = ref<Candidate>()
const opened = ref(false)
const project = ref<API.ProjectVO>()
const canExtract = computed(
  () => project.value?.projectRole === 'manager' && project.value?.status === 'active',
)
const factTypeLabels: Record<string, string> = {
  RESPONSIBLE_PERSON: '负责人',
  DELIVERY_DATE: '交付日期',
  CUSTOMER_PREFERENCE: '客户偏好',
}
const labels: Record<string, string> = {
  ASSERTION: '明确陈述',
  PLAN: '计划',
  PROPOSAL: '未确认建议',
  UNDETERMINED: '待定',
}
async function call<T>(url: string, options: object = {}) {
  return apiResult((await request<{ code: number; message: string; data: T }>(url, options)).data)
}
async function loadDocuments() {
  const token = ++documentSequence
  documentsLoading.value = true
  try {
    const page = await call<{ records: Document[]; totalRow: number }>('/document/list', {
      params: {
        projectId,
        keyword: appliedDocumentKeyword.value,
        pageNum: documentPage.value,
        pageSize: documentPageSize.value,
      },
    })
    if (token !== documentSequence) return
    documents.value = page.records
    totalDocuments.value = page.totalRow
  } catch (error) {
    if (token === documentSequence) reportError(error)
  } finally {
    if (token === documentSequence) documentsLoading.value = false
  }
}
function searchDocuments() {
  appliedDocumentKeyword.value = documentKeyword.value.trim()
  documentPage.value = 1
  void loadDocuments()
}
async function chooseDocument(document: Document) {
  if (document.status !== 'READY' || extracting.value) return
  selectedDocument.value = document
  documentId.value = document.id
  pickerOpen.value = false
  await router.replace({ query: { ...route.query, documentId: document.id } })
  await loadResult()
}
async function initialize() {
  try {
    project.value = apiResult((await getProject({ id: projectId })).data)
    const requestedId = Number(route.query.documentId)
    if (Number.isSafeInteger(requestedId) && requestedId > 0) {
      const document = await call<Document & { projectId: number }>('/document/get', {
        params: { id: requestedId },
      })
      if (document.projectId !== projectId) throw new Error('资料不属于当前项目')
      selectedDocument.value = document
      documentId.value = document.id
      await loadResult()
    }
  } catch (error) {
    reportError(error)
  }
}
function openPicker() {
  pickerOpen.value = true
  void loadDocuments()
}
let sequence = 0
async function loadResult() {
  const token = ++sequence
  extraction.value = null
  selected.value = undefined
  opened.value = false
  paragraphs.value = []
  if (!documentId.value) return
  loading.value = true
  try {
    const [result, source] = await Promise.all([
      call<Extraction | null>('/document/extraction', { params: { documentId: documentId.value } }),
      call<Paragraph[]>('/document/paragraphs', { params: { id: documentId.value } }),
    ])
    if (token !== sequence) return
    extraction.value = result
    paragraphs.value = source
  } catch (error) {
    reportError(error)
  } finally {
    if (token === sequence) loading.value = false
  }
}
async function extract() {
  if (!documentId.value || extracting.value) return
  extracting.value = true
  try {
    const result = await call<Extraction>('/document/extraction', {
      method: 'POST',
      data: { id: documentId.value },
      timeout: 180000,
    })
    extraction.value = result
    if (result.status === 'READY') message.success('候选提取完成，结果尚待人工审核')
  } catch (error) {
    reportError(error)
    await loadResult()
  } finally {
    extracting.value = false
  }
}
function inspect(candidate: Candidate) {
  selected.value = candidate
  opened.value = true
}
onBeforeUnmount(() => {
  sequence++
  documentSequence++
})
onMounted(initialize)
</script>
<template>
  <section>
    <RouterLink :to="'/projects/' + projectId">← 返回项目详情</RouterLink>
    <h1>候选事实提取</h1>
    <p class="intro">从项目资料提取候选信息，核对每条内容的原文依据。</p>
    <a-card title="资料来源">
      <a-space wrap>
        <div class="selected-document">
          <strong>{{ selectedDocument?.title || '尚未选择资料' }}</strong>
          <span>{{
            selectedDocument ? '原文已解析，可用于候选提取' : '从当前项目的资料列表中选择'
          }}</span>
        </div>
        <a-button :disabled="extracting" @click="openPicker">{{
          selectedDocument ? '更换资料' : '选择资料'
        }}</a-button>
        <a-button
          v-if="canExtract"
          type="primary"
          :loading="extracting"
          :disabled="
            !documentId ||
            loading ||
            extraction?.status === 'READY' ||
            extraction?.status === 'RUNNING'
          "
          @click="extract"
          >{{ extraction?.status === 'FAILED' ? '重试提取' : '提取候选事实' }}</a-button
        >
        <a-button :disabled="!documentId || extracting" @click="loadResult">刷新结果</a-button>
      </a-space>
    </a-card>
    <a-modal v-model:open="pickerOpen" title="选择项目资料" :footer="null" :width="800">
      <a-form layout="inline" style="margin: 20px 0; gap: 12px">
        <a-form-item label="资料名称"
          ><a-input
            v-model:value="documentKeyword"
            allow-clear
            placeholder="输入名称搜索"
            @press-enter="searchDocuments"
            @change="!documentKeyword.trim() && searchDocuments()"
        /></a-form-item>
        <a-form-item><a-button type="primary" @click="searchDocuments">搜索</a-button></a-form-item>
      </a-form>
      <a-table
        :data-source="documents"
        :loading="documentsLoading"
        row-key="id"
        :scroll="{ x: 500 }"
        :pagination="{
          current: documentPage,
          pageSize: documentPageSize,
          total: totalDocuments,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50'],
          showTotal: (total: number) => '共 ' + total + ' 份资料',
          onChange: (page: number, size: number) => {
            documentPage = page
            documentPageSize = size
            void loadDocuments()
          },
        }"
      >
        <a-table-column title="资料名称" data-index="title" />
        <a-table-column title="解析状态"
          ><template #default="{ record }"
            ><a-tag :color="record.status === 'READY' ? 'green' : 'red'">{{
              record.status === 'READY' ? '已解析' : '解析失败'
            }}</a-tag></template
          ></a-table-column
        >
        <a-table-column title="操作"
          ><template #default="{ record }"
            ><a-button
              type="link"
              :disabled="record.status !== 'READY'"
              @click="chooseDocument(record)"
              >{{ record.id === documentId ? '已选中' : '选择' }}</a-button
            ></template
          ></a-table-column
        >
      </a-table>
      <RouterLink :to="'/projects/' + projectId + '/documents'"
        >前往资料管理上传或处理资料</RouterLink
      >
    </a-modal>
    <a-spin :spinning="loading || extracting">
      <a-alert
        v-if="extraction?.status === 'FAILED'"
        type="error"
        show-icon
        :message="extraction.failureReason"
        class="notice"
      />
      <a-alert
        v-if="extraction?.status === 'RUNNING'"
        type="info"
        show-icon
        message="资料正在提取，请稍后刷新结果。"
        class="notice"
      />
      <template v-if="extraction?.status === 'READY'">
        <a-alert
          type="info"
          show-icon
          message="以下内容为AI提取候选，尚未审核生效。"
          class="notice"
        />
        <a-alert
          v-for="warning in extraction.result?.warnings"
          :key="warning"
          type="warning"
          :message="warning"
          class="notice"
        />
        <a-table
          :data-source="extraction.result?.candidates"
          :pagination="{ pageSize: 10, showSizeChanger: true }"
          :scroll="{ x: 750 }"
        >
          <a-table-column title="类型"
            ><template #default="{ record }">{{
              factTypeLabels[record.factType] || '未分类'
            }}</template></a-table-column
          >
          <a-table-column title="主体" data-index="subject" /><a-table-column
            title="属性"
            data-index="attribute"
          /><a-table-column title="候选内容" data-index="value" />
          <a-table-column title="原文性质"
            ><template #default="{ record }"
              ><a-tag>{{ labels[record.nature] || record.nature }}</a-tag></template
            ></a-table-column
          >
          <a-table-column title="操作"
            ><template #default="{ record }"
              ><a-button type="link" @click="inspect(record)">核对原文</a-button></template
            ></a-table-column
          >
        </a-table>
      </template>
      <a-empty
        v-else-if="!loading && !extracting && !extraction"
        description="选择资料并提取候选事实"
        style="margin-top: 40px"
      />
    </a-spin>
    <a-drawer v-model:open="opened" title="候选与原文依据" width="min(780px,100vw)">
      <template v-if="selected">
        <h2>{{ selected.subject }} · {{ selected.attribute }}</h2>
        <p>{{ selected.value }}</p>
        <a-tag>{{ labels[selected.nature] }}</a-tag>
        <section v-for="evidence in selected.evidence" :key="evidence.paragraphId" class="evidence">
          <h3>
            第 {{ paragraphs.find((item) => item.id === evidence.paragraphId)?.paragraphNumber }} 段
          </h3>
          <blockquote>{{ evidence.quote }}</blockquote>
          <p class="original">
            {{
              paragraphs.find((item) => item.id === evidence.paragraphId)?.content ||
              '原文已变化，请重新确认来源'
            }}
          </p>
        </section>
      </template>
    </a-drawer>
  </section>
</template>
<style scoped>
.selected-document {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 220px;
  max-width: 100%;
  padding-right: 12px;
}
.selected-document strong {
  overflow-wrap: anywhere;
}
.selected-document span {
  font-size: 13px;
  color: #64748b;
}

h1 {
  font-size: 28px;
  margin: 24px 0 12px;
  color: #18243b;
}
.intro {
  color: #64748b;
  margin-bottom: 24px;
}
.notice {
  margin: 20px 0;
}
.evidence {
  margin-top: 28px;
}
blockquote {
  margin: 16px 0;
  padding: 16px;
  border-left: 3px solid #1677ff;
  background: #f4f7fc;
  white-space: pre-wrap;
}
.original {
  line-height: 1.9;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
