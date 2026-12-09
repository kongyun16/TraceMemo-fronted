<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { message } from 'ant-design-vue'

type AuditStatus = 'pending' | 'approved' | 'rejected'
interface Candidate {
  id: number
  subject: string
  attribute: string
  value: string
  nature: string
  quote: string
  paragraph: number
  status: AuditStatus
  opinion?: string
  reviewedAt?: string
}
const projectId = useRoute().params.id
const documentTitle = 'TraceMemo 项目周会纪要'
const candidates = ref<Candidate[]>([])
const extracted = ref(false)
const extracting = ref(false)
const keyword = ref('')
const appliedKeyword = ref('')
const status = ref<AuditStatus>()
const current = ref(1)
const pageSize = ref(5)
const selected = ref<Candidate>()
const drawerOpen = ref(false)
const opinion = ref('')
const decision = ref<AuditStatus>('approved')
const confirming = ref(false)
const stats = computed(() => ({
  pending: candidates.value.filter((item) => item.status === 'pending').length,
  approved: candidates.value.filter((item) => item.status === 'approved').length,
  rejected: candidates.value.filter((item) => item.status === 'rejected').length,
}))
const filtered = computed(() =>
  candidates.value.filter(
    (item) =>
      (!status.value || item.status === status.value) &&
      (!appliedKeyword.value ||
        [item.subject, item.attribute, item.value].some((value) =>
          value.includes(appliedKeyword.value),
        )),
  ),
)
const statusLabels: Record<AuditStatus, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
}
const colors: Record<AuditStatus, string> = {
  pending: 'gold',
  approved: 'green',
  rejected: 'default',
}
const effectiveFacts = computed(() => candidates.value.filter((item) => item.status === 'approved'))
const activeTab = ref('candidates')
const sampleRows = [
  {
    subject: '资料管理模块',
    attribute: '联调截止日期',
    value: '2026年12月15日',
    nature: '计划',
    quote: '资料管理模块计划于2026年12月15日完成联调。',
    paragraph: 3,
  },
  {
    subject: '后端接口开发',
    attribute: '负责人',
    value: '李昕',
    nature: '明确安排',
    quote: '李昕负责后端接口开发，林青负责前端页面开发，陈晨负责功能测试。',
    paragraph: 3,
  },
  {
    subject: 'PDF导入',
    attribute: '支持范围',
    value: '优先支持带文本层的PDF',
    nature: '未确认建议',
    quote: '林青建议优先支持带有文本层的PDF。该建议尚未确认，本阶段暂不安排开发。',
    paragraph: 6,
  },
]
async function extract() {
  if (extracted.value || extracting.value) return
  extracting.value = true
  await new Promise((resolve) => setTimeout(resolve, 700))
  candidates.value = sampleRows.map((row, index) => ({ ...row, id: index + 1, status: 'pending' }))
  extracted.value = true
  extracting.value = false
  message.success('演示提取完成，生成3条候选事实')
}
function search() {
  appliedKeyword.value = keyword.value.trim()
  current.value = 1
}
function inspect(candidate: Candidate) {
  selected.value = candidate
  opinion.value = ''
  drawerOpen.value = true
}
function prepareReview(value: AuditStatus) {
  decision.value = value
  confirming.value = true
}
function review() {
  if (!selected.value || selected.value.status !== 'pending') return
  if (decision.value === 'rejected' && !opinion.value.trim()) {
    message.warning('请填写驳回原因')
    return
  }
  if (decision.value === 'approved' && selected.value.nature === '未确认建议') {
    message.warning('该内容仍是未确认建议，请驳回或等待原文确认后重新提取')
    return
  }
  selected.value.status = decision.value
  selected.value.opinion = opinion.value.trim()
  selected.value.reviewedAt = new Date().toLocaleString()
  confirming.value = false
  message.success(decision.value === 'approved' ? '演示审核通过，已加入有效记忆' : '演示候选已驳回')
}
const sourceParagraphs = reactive<Record<number, string>>({
  3: '李昕负责后端接口开发，林青负责前端页面开发，陈晨负责功能测试。资料管理模块计划于2026年12月15日完成联调。',
  6: '对于后续的PDF导入功能，林青建议优先支持带有文本层的PDF。该建议尚未确认，本阶段暂不安排开发。',
})
</script>

<template>
  <section class="audit-page">
    <RouterLink :to="'/projects/' + projectId">← 项目详情</RouterLink>
    <header class="heading">
      <div>
        <h1>候选事实审核</h1>
        <p>核对提取内容与原文依据，确认后纳入项目记忆。</p>
      </div>
    </header>
    <a-alert
      type="info"
      show-icon
      message="交互演示 · 使用示例资料，尚未连接AI提取及审核接口；刷新后恢复初始状态。"
    />
    <a-card class="source-card" title="提取来源">
      <div class="source-row">
        <div>
          <strong>{{ documentTitle }}</strong>
          <p>示例会议纪要 · 7个原文段落</p>
        </div>
        <a-button type="primary" :loading="extracting" :disabled="extracted" @click="extract">{{
          extracted ? '已完成提取' : '提取候选事实'
        }}</a-button>
      </div>
    </a-card>
    <div class="stats">
      <div>
        <span>待审核</span><strong>{{ stats.pending }}</strong>
      </div>
      <div>
        <span>已通过</span><strong>{{ stats.approved }}</strong>
      </div>
      <div>
        <span>已驳回</span><strong>{{ stats.rejected }}</strong>
      </div>
    </div>
    <a-tabs v-model:active-key="activeTab">
      <a-tab-pane key="candidates" tab="候选事实">
        <a-form layout="inline" class="filters">
          <a-form-item label="事实内容"
            ><a-input
              v-model:value="keyword"
              allow-clear
              placeholder="主体、属性或内容"
              @press-enter="search"
              @change="!keyword.trim() && search()"
          /></a-form-item>
          <a-form-item label="审核状态"
            ><a-select
              v-model:value="status"
              allow-clear
              placeholder="全部状态"
              style="width: 140px"
              :options="Object.entries(statusLabels).map(([value, label]) => ({ value, label }))"
              @change="current = 1"
          /></a-form-item>
          <a-form-item><a-button type="primary" @click="search">搜索</a-button></a-form-item>
        </a-form>
        <a-table
          :data-source="filtered"
          row-key="id"
          :scroll="{ x: 800 }"
          :pagination="{
            current,
            pageSize,
            showSizeChanger: true,
            pageSizeOptions: ['5', '10', '20'],
            showTotal: (total: number) => '共 ' + total + ' 条',
            onChange: (page: number, size: number) => {
              current = page
              pageSize = size
            },
          }"
        >
          <template #emptyText
            ><a-empty
              :description="
                extracted ? '暂无符合条件的候选事实' : '选择上方提取操作，查看候选事实'
              "
          /></template>
          <a-table-column title="主体" data-index="subject" />
          <a-table-column title="属性" data-index="attribute" />
          <a-table-column title="提取内容" data-index="value" />
          <a-table-column title="原文性质" data-index="nature" />
          <a-table-column title="状态"
            ><template #default="{ record }"
              ><a-tag :color="colors[record.status as AuditStatus]">{{
                statusLabels[record.status as AuditStatus]
              }}</a-tag></template
            ></a-table-column
          >
          <a-table-column title="操作"
            ><template #default="{ record }"
              ><a-button type="link" @click="inspect(record)">{{
                record.status === 'pending' ? '核对与审核' : '查看详情'
              }}</a-button></template
            ></a-table-column
          >
        </a-table>
      </a-tab-pane>
      <a-tab-pane key="facts" :tab="'有效记忆（' + effectiveFacts.length + '）'">
        <a-empty v-if="!effectiveFacts.length" description="审核通过后，事实将在这里展示" />
        <a-card v-for="fact in effectiveFacts" :key="fact.id" class="fact-card"
          ><a-tag color="green">有效 · 版本1</a-tag>
          <h3>{{ fact.subject }} · {{ fact.attribute }}</h3>
          <p>{{ fact.value }}</p>
          <a-button type="link" @click="inspect(fact)">查看审核记录与原文</a-button></a-card
        >
      </a-tab-pane>
    </a-tabs>
    <a-drawer v-model:open="drawerOpen" title="核对候选事实" width="min(820px, 100vw)">
      <template v-if="selected">
        <a-tag :color="colors[selected.status]">{{ statusLabels[selected.status] }}</a-tag>
        <h2>{{ selected.subject }}</h2>
        <a-descriptions bordered :column="1"
          ><a-descriptions-item label="属性">{{ selected.attribute }}</a-descriptions-item
          ><a-descriptions-item label="提取内容">{{ selected.value }}</a-descriptions-item
          ><a-descriptions-item label="原文性质">{{
            selected.nature
          }}</a-descriptions-item></a-descriptions
        >
        <h3>原文依据</h3>
        <p class="source-label">{{ documentTitle }} · 第{{ selected.paragraph }}段</p>
        <blockquote>{{ sourceParagraphs[selected.paragraph] }}</blockquote>
        <p class="quote-label">提取引用</p>
        <p>{{ selected.quote }}</p>
        <a-alert
          v-if="selected.nature === '未确认建议'"
          type="warning"
          show-icon
          message="原文尚未确认，不能作为确定事实批准。"
        />
        <template v-if="selected.status === 'pending'"
          ><h3>审核意见</h3>
          <a-textarea
            v-model:value="opinion"
            :rows="3"
            :maxlength="500"
            show-count
            placeholder="补充核对意见，驳回时必填"
          /><a-space class="actions"
            ><a-button
              type="primary"
              :disabled="selected.nature === '未确认建议'"
              @click="prepareReview('approved')"
              >审核通过</a-button
            ><a-button danger @click="prepareReview('rejected')">驳回</a-button></a-space
          ></template
        >
        <template v-else
          ><h3>审核记录</h3>
          <p>当前用户 · {{ selected.reviewedAt }}</p>
          <p>{{ selected.opinion || '审核通过' }}</p></template
        >
      </template>
    </a-drawer>
    <a-modal
      v-model:open="confirming"
      :title="decision === 'approved' ? '确认审核通过？' : '确认驳回？'"
      ok-text="确认"
      cancel-text="取消"
      @ok="review"
      ><p>
        {{
          decision === 'approved'
            ? '通过后，该候选将成为演示项目的有效记忆。请确认内容和原文一致。'
            : '驳回后，该候选不会进入有效记忆。'
        }}
      </p></a-modal
    >
  </section>
</template>
<style scoped>
.heading {
  margin: 24px 0;
}
h1 {
  margin: 0 0 10px;
  font-size: 28px;
  color: #18243b;
}
.heading p,
.source-row p,
.source-label,
.quote-label {
  color: #64748b;
}
.source-card {
  margin: 24px 0;
}
.source-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}
.source-row p {
  margin: 8px 0 0;
}
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}
.stats > div {
  background: #f3f7ff;
  border: 1px solid #e1eaff;
  border-radius: 12px;
  padding: 20px;
}
.stats span {
  color: #64748b;
  display: block;
}
.stats strong {
  font-size: 30px;
  color: #1859bc;
}
.filters {
  gap: 16px;
  margin: 8px 0 24px;
}
blockquote {
  margin: 16px 0;
  padding: 18px;
  background: #f5f8fd;
  border-left: 3px solid #1677ff;
  line-height: 1.9;
}
h3 {
  margin-top: 28px;
}
.actions {
  margin-top: 28px;
}
.fact-card {
  margin-bottom: 16px;
}
@media (max-width: 600px) {
  .source-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .stats > div {
    padding: 12px;
  }
  .stats {
    gap: 8px;
  }
}
</style>
