<script setup lang="ts">
import { ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import request from '@/request'
import { apiResult, reportError } from '@/utils/apiResult'

interface Candidate {
  id: number
  subject: string
  attribute: string
  factType: string
  value: string
  nature: string
  evidenceJson: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  effectiveState?: 'ACTIVE' | 'REVOKED' | 'SUPERSEDED'
  reviewReason?: string
  reviewerId?: number
  reviewedAt?: string
}
interface Fact {
  id: number
  subject: string
  attribute: string
  factType: string
  version: number
  currentVersionId?: number
  value?: string
  sourceSnapshot?: string
}
interface Version {
  id: number
  version: number
  value: string
  sourceSnapshot: string
  reason: string
  operatorId: number
  createTime: string
}
interface Review {
  id: number
  action: string
  beforeVersion: number
  afterVersion: number
  operatorId: number
  reason: string
  createTime: string
}
interface Snapshot {
  title: string
  evidence: { paragraphId: number; quote: string }[]
  paragraphs: { id: number; paragraphNumber: number; content: string }[]
}
const props = defineProps<{
  projectId: number
  documentId?: number
  canReview: boolean
  refreshKey: number
}>()
const candidates = ref<Candidate[]>([])
const facts = ref<Fact[]>([])
const loading = ref(false)
const busy = ref(false)
const error = ref(false)
const selected = ref<Candidate>()
const currentFact = ref<Fact>()
const value = ref('')
const reason = ref('')
const opened = ref(false)
const historyOpen = ref(false)
const versions = ref<Version[]>([])
const reviews = ref<Review[]>([])
const historyFact = ref<Fact>()
const revokeOpen = ref(false)
const revokeReason = ref('')
const activeTab = ref('candidates')
const labels: Record<string, string> = {
  PENDING: '待审核',
  APPROVED: '已通过',
  REJECTED: '已驳回',
  APPROVE: '确认',
  REVOKE: '撤销',
  REJECT: '驳回',
}
const effectiveLabels: Record<string, string> = {
  ACTIVE: '当前有效',
  REVOKED: '已撤销',
  SUPERSEDED: '已被替代',
}
function candidateLabel(candidate: Candidate) {
  return candidate.status === 'APPROVED'
    ? effectiveLabels[candidate.effectiveState || ''] || '已通过'
    : labels[candidate.status]
}
const natureLabels: Record<string, string> = {
  ASSERTION: '明确陈述',
  PLAN: '计划',
  PROPOSAL: '未确认建议',
  UNDETERMINED: '待定',
}
function snapshot(json?: string): Snapshot | undefined {
  try {
    return json ? JSON.parse(json) : undefined
  } catch {
    return undefined
  }
}
async function call<T>(url: string, options: object = {}) {
  return apiResult((await request<{ code: number; message: string; data: T }>(url, options)).data)
}
let sequence = 0
async function load() {
  const token = ++sequence
  loading.value = true
  error.value = false
  try {
    const [candidateRows, factRows] = await Promise.all([
      props.documentId
        ? call<Candidate[]>('/fact/candidates', { params: { documentId: props.documentId } })
        : Promise.resolve([]),
      call<Fact[]>('/fact/list', { params: { projectId: props.projectId } }),
    ])
    if (token !== sequence) return
    candidates.value = candidateRows
    facts.value = factRows
  } catch (cause) {
    if (token === sequence) {
      error.value = true
      reportError(cause)
    }
  } finally {
    if (token === sequence) loading.value = false
  }
}
function inspect(candidate: Candidate) {
  selected.value = candidate
  currentFact.value = facts.value.find(
    (fact) =>
      fact.subject === candidate.subject &&
      fact.attribute === candidate.attribute &&
      fact.factType === candidate.factType,
  )
  value.value = candidate.value
  reason.value = ''
  opened.value = true
}
async function review(action: 'APPROVE' | 'REJECT') {
  if (!selected.value || busy.value) return
  if (!reason.value.trim()) {
    message.warning('请填写审核理由')
    return
  }
  busy.value = true
  try {
    await call('/fact/review', {
      method: 'POST',
      data: {
        candidateId: selected.value.id,
        action,
        expectedVersion: currentFact.value?.version ?? 0,
        correctedValue: value.value,
        reason: reason.value,
      },
    })
    message.success(action === 'APPROVE' ? '已确认并生成有效版本' : '候选已驳回')
    opened.value = false
    await load()
  } catch (cause) {
    reportError(cause)
    opened.value = false
    await load()
  } finally {
    busy.value = false
  }
}
async function history(fact: Fact) {
  loading.value = true
  try {
    const [versionRows, reviewRows] = await Promise.all([
      call<Version[]>('/fact/versions', { params: { factId: fact.id } }),
      call<Review[]>('/fact/reviews', { params: { factId: fact.id } }),
    ])
    historyFact.value = fact
    versions.value = versionRows
    reviews.value = reviewRows
    historyOpen.value = true
  } catch (cause) {
    reportError(cause)
  } finally {
    loading.value = false
  }
}
function prepareRevoke(fact: Fact) {
  currentFact.value = fact
  revokeReason.value = ''
  revokeOpen.value = true
}
async function revoke() {
  if (busy.value || !currentFact.value) return
  if (!revokeReason.value.trim()) {
    message.warning('请填写撤销理由')
    return
  }
  busy.value = true
  try {
    await call('/fact/review', {
      method: 'POST',
      data: {
        factId: currentFact.value.id,
        action: 'REVOKE',
        expectedVersion: currentFact.value.version,
        reason: revokeReason.value,
      },
    })
    message.success('已撤销，当前无生效值')
    revokeOpen.value = false
    await load()
  } catch (cause) {
    reportError(cause)
    revokeOpen.value = false
    await load()
  } finally {
    busy.value = false
  }
}
watch(
  () => [props.documentId, props.refreshKey],
  () => {
    opened.value = false
    void load()
  },
  { immediate: true },
)
</script>
<template>
  <section class="audit-panel">
    <a-result v-if="error" status="warning" title="审核记录加载失败"
      ><template #extra><a-button @click="load">重试</a-button></template></a-result
    >
    <a-tabs v-else v-model:active-key="activeTab">
      <a-tab-pane key="candidates" tab="候选审核">
        <a-table
          :data-source="candidates"
          :loading="loading"
          row-key="id"
          :pagination="{ pageSize: 10, showSizeChanger: true }"
          :scroll="{ x: 800 }"
        >
          <a-table-column title="主体" data-index="subject" /><a-table-column
            title="属性"
            data-index="attribute"
          /><a-table-column title="候选值" data-index="value" />
          <a-table-column title="性质"
            ><template #default="{ record }">{{
              natureLabels[record.nature]
            }}</template></a-table-column
          >
          <a-table-column title="当前状态"
            ><template #default="{ record }"
              ><a-tag
                :color="
                  record.status === 'PENDING'
                    ? 'gold'
                    : record.status === 'APPROVED' && record.effectiveState === 'ACTIVE'
                      ? 'green'
                      : 'default'
                "
                >{{ candidateLabel(record) }}</a-tag
              ></template
            ></a-table-column
          >
          <a-table-column title="操作"
            ><template #default="{ record }"
              ><a-button type="link" @click="inspect(record)">{{
                record.status === 'PENDING' && canReview ? '核对并审核' : '查看依据'
              }}</a-button></template
            ></a-table-column
          >
        </a-table>
      </a-tab-pane>
      <a-tab-pane key="facts" tab="项目记忆">
        <a-table
          :data-source="facts"
          :loading="loading"
          row-key="id"
          :pagination="{ pageSize: 10, showSizeChanger: true }"
          :scroll="{ x: 800 }"
        >
          <a-table-column title="主体" data-index="subject" /><a-table-column
            title="属性"
            data-index="attribute"
          />
          <a-table-column title="当前有效值"
            ><template #default="{ record }">{{
              record.currentVersionId ? record.value : '暂无已确认记录'
            }}</template></a-table-column
          >
          <a-table-column title="操作"
            ><template #default="{ record }"
              ><a-space
                ><a-button type="link" @click="history(record)">版本与审核历史</a-button
                ><a-button
                  v-if="canReview && record.currentVersionId"
                  type="link"
                  danger
                  @click="prepareRevoke(record)"
                  >撤销</a-button
                ></a-space
              ></template
            ></a-table-column
          >
        </a-table>
      </a-tab-pane>
    </a-tabs>
    <a-drawer
      v-model:open="opened"
      title="核对候选与当前值"
      width="min(1000px,100vw)"
      :closable="!busy"
      :mask-closable="!busy"
    >
      <template v-if="selected">
        <h2>{{ selected.subject }} · {{ selected.attribute }}</h2>
        <div class="comparison">
          <a-card title="当前有效值"
            ><strong>{{
              currentFact?.currentVersionId ? currentFact.value : '暂无已确认记录'
            }}</strong>
            <template v-if="snapshot(currentFact?.sourceSnapshot)"
              ><p>{{ snapshot(currentFact?.sourceSnapshot)?.title }}</p>
              <blockquote
                v-for="evidence in snapshot(currentFact?.sourceSnapshot)?.evidence"
                :key="evidence.paragraphId"
              >
                {{ evidence.quote }}
              </blockquote></template
            >
          </a-card>
          <a-card title="新候选值"
            ><strong>{{ selected.value }}</strong>
            <p>{{ natureLabels[selected.nature] }}</p>
            <p>{{ snapshot(selected.evidenceJson)?.title }}</p>
            <div
              v-for="paragraph in snapshot(selected.evidenceJson)?.paragraphs"
              :key="paragraph.id"
            >
              <small>第{{ paragraph.paragraphNumber }}段</small>
              <blockquote>{{ paragraph.content }}</blockquote>
            </div>
          </a-card>
        </div>
        <a-alert
          v-if="selected.nature === 'PROPOSAL' || selected.nature === 'UNDETERMINED'"
          type="warning"
          show-icon
          message="原文包含建议或待定信息。确认前请核实，不应将其直接改写为既定安排。"
          class="notice"
        />
        <template v-if="selected.status === 'PENDING' && canReview">
          <a-form layout="vertical" class="notice">
            <a-form-item label="确认值（可修正后确认）"
              ><a-textarea v-model:value="value" :rows="3" :maxlength="5000" :disabled="busy"
            /></a-form-item>
            <a-form-item label="审核理由"
              ><a-textarea
                v-model:value="reason"
                :rows="3"
                :maxlength="1000"
                :disabled="busy"
                placeholder="说明确认、修正或驳回的依据"
            /></a-form-item>
          </a-form>
          <a-space
            ><a-popconfirm
              title="确认该值生效并保留版本记录？"
              ok-text="确认"
              cancel-text="取消"
              @confirm="review('APPROVE')"
              ><a-button type="primary" :loading="busy">确认生效</a-button></a-popconfirm
            ><a-button danger :disabled="busy" @click="review('REJECT')">驳回</a-button></a-space
          >
        </template>
        <template v-else-if="selected.status !== 'PENDING'"
          ><h3>历史审核结果</h3>
          <a-tag v-if="selected.status === 'APPROVED'">{{ candidateLabel(selected) }}</a-tag>
          <p>
            {{ labels[selected.status] }} · 审核人ID {{ selected.reviewerId }} ·
            {{ selected.reviewedAt }}
          </p>
          <p>{{ selected.reviewReason }}</p></template
        >
      </template>
    </a-drawer>
    <a-drawer
      v-model:open="historyOpen"
      :title="historyFact?.subject + ' · ' + historyFact?.attribute"
      width="min(850px,100vw)"
    >
      <h3>操作记录</h3>
      <a-timeline
        ><a-timeline-item v-for="record in reviews" :key="record.id"
          ><strong>{{ labels[record.action] }}</strong>
          <p>{{ record.createTime }} · 操作人ID {{ record.operatorId }}</p>
          <p>版本 {{ record.beforeVersion }} → {{ record.afterVersion }}</p>
          <p>{{ record.reason }}</p></a-timeline-item
        ></a-timeline
      >
      <h3>已确认的历史版本</h3>
      <a-card
        v-for="version in versions"
        :key="version.id"
        class="notice"
        :title="'版本 ' + version.version"
      >
        <a-tag v-if="historyFact?.currentVersionId === version.id" color="green">当前有效</a-tag>
        <p>{{ version.value }}</p>
        <p>{{ version.reason }}</p>
        <p>{{ snapshot(version.sourceSnapshot)?.title }}</p>
        <blockquote
          v-for="paragraph in snapshot(version.sourceSnapshot)?.paragraphs"
          :key="paragraph.id"
        >
          第{{ paragraph.paragraphNumber }}段 · {{ paragraph.content }}
        </blockquote>
      </a-card>
    </a-drawer>
    <a-modal
      v-model:open="revokeOpen"
      title="撤销当前有效值"
      ok-text="确认撤销"
      cancel-text="取消"
      :confirm-loading="busy"
      @ok="revoke"
      ><p>撤销后将无生效值，历史版本不会自动恢复。</p>
      <a-textarea
        v-model:value="revokeReason"
        :rows="3"
        :maxlength="1000"
        placeholder="请填写撤销理由"
    /></a-modal>
  </section>
</template>
<style scoped>
.audit-panel {
  margin-top: 24px;
}
.comparison {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin: 24px 0;
}
blockquote {
  margin: 12px 0;
  padding: 14px;
  border-left: 3px solid #b4c9e9;
  background: #f5f8fc;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.8;
}
.notice {
  margin: 20px 0;
}
@media (max-width: 700px) {
  .comparison {
    grid-template-columns: 1fr;
  }
}
</style>
