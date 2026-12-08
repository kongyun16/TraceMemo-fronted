<script setup lang="ts">
import request from '@/request'
import { watch, computed, onMounted, onBeforeUnmount, ref, reactive } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { createProject as create } from '@/api/projectController'
import { apiResult, reportError } from '@/utils/apiResult'

const router = useRouter()
const projects = ref<API.ProjectVO[]>([])
const loading = ref(false)
const failed = ref(false)
const open = ref(false)
const saving = ref(false)
const form = reactive({ projectName: '', description: '' })

const query = reactive({
  projectName: '',
  status: undefined as string | undefined,
  projectRole: undefined as string | undefined,
})
const appliedQuery = reactive({ ...query })
const current = ref(1)
const pageSize = ref(10)
const total = ref(0)
const filteredProjects = computed(() => projects.value)
const visibleProjects = computed(() => projects.value)
async function load() {
  const version = ++requestVersion
  loading.value = true
  failed.value = false
  try {
    const page = apiResult(
      (
        await request<{
          code: number
          message: string
          data: { records: API.ProjectVO[]; totalRow: number }
        }>('/project/list/page', {
          method: 'POST',
          data: { ...appliedQuery, pageNum: current.value, pageSize: pageSize.value },
        })
      ).data,
    )
    if (version !== requestVersion) return
    projects.value = page.records
    total.value = page.totalRow
  } catch (error) {
    if (version !== requestVersion) return
    failed.value = true
    reportError(error)
  } finally {
    if (version === requestVersion) loading.value = false
  }
}

function startCreate() {
  form.projectName = ''
  form.description = ''
  open.value = true
}

async function submit() {
  if (saving.value) return
  saving.value = true
  try {
    const id = apiResult(
      (await create({ projectName: form.projectName.trim(), description: form.description })).data,
    )
    open.value = false
    message.success('项目已创建')
    await router.push({ name: '项目详情', params: { id } })
  } catch (error) {
    reportError(error)
  } finally {
    saving.value = false
  }
}
let requestVersion = 0
function applyQuery() {
  Object.assign(appliedQuery, query, { projectName: query.projectName.trim() })
  if (current.value !== 1) {
    current.value = 1
  } else {
    void load()
  }
}
watch(
  () => query.projectName,
  (value, previous) => {
    if (!value.trim() && previous.trim()) applyQuery()
  },
)
watch([() => query.status, () => query.projectRole, pageSize], applyQuery)
watch(current, () => {
  void load()
})
onBeforeUnmount(() => {
  requestVersion++
})
onMounted(load)
</script>

<template>
  <section class="projects-page">
    <div class="page-toolbar">
      <div>
        <h1>我的项目</h1>
        <p>查看你参与的项目，维护项目资料与成员。</p>
      </div>
      <a-button type="primary" @click="startCreate">创建项目</a-button>
    </div>
    <a-form layout="inline" class="query-form">
      <a-form-item label="项目名称"
        ><a-input v-model:value="query.projectName" allow-clear
      /></a-form-item>
      <a-form-item label="项目状态"
        ><a-select
          v-model:value="query.status"
          allow-clear
          placeholder="全部状态"
          style="width: 140px"
          :options="[
            { label: '进行中', value: 'active' },
            { label: '已归档', value: 'archived' },
          ]"
      /></a-form-item>
      <a-form-item label="我的角色"
        ><a-select
          v-model:value="query.projectRole"
          allow-clear
          placeholder="全部角色"
          style="width: 140px"
          :options="[
            { label: '项目经理', value: 'manager' },
            { label: '项目成员', value: 'member' },
          ]"
      /></a-form-item>
      <a-form-item label="每页数量"
        ><a-input-number v-model:value="pageSize" :min="1" :max="100" :precision="0"
      /></a-form-item>
      <a-form-item><a-button type="primary" @click="applyQuery">搜索</a-button></a-form-item>
    </a-form>
    <a-spin :spinning="loading">
      <a-result v-if="failed" status="warning" title="项目加载失败"
        ><template #extra><a-button @click="load">重试</a-button></template></a-result
      >
      <div v-else-if="filteredProjects.length" class="project-grid">
        <RouterLink
          v-for="project in visibleProjects"
          :key="project.id"
          :to="{ name: '项目详情', params: { id: project.id } }"
          class="project-link"
        >
          <a-card hoverable>
            <div class="project-tags">
              <a-tag :color="project.projectRole === 'manager' ? 'blue' : 'default'">{{
                project.projectRole === 'manager' ? '项目经理' : '项目成员'
              }}</a-tag
              ><a-tag v-if="project.status === 'archived'">已归档</a-tag>
            </div>
            <h2>{{ project.projectName }}</h2>
            <p class="project-description">{{ project.description || '暂无项目简介' }}</p>
            <span class="open-project">查看项目 <span aria-hidden="true">→</span></span>
          </a-card>
        </RouterLink>
      </div>
      <a-empty v-else-if="!loading" description="暂无符合条件的项目"
        ><a-button type="primary" @click="startCreate">创建第一个项目</a-button></a-empty
      >
    </a-spin>
    <a-pagination
      v-if="filteredProjects.length"
      v-model:current="current"
      v-model:page-size="pageSize"
      :total="total"
      show-size-changer
      show-quick-jumper
      :page-size-options="['10', '20', '50', '100']"
      :show-total="(total: number) => '共 ' + total + ' 个项目'"
      style="margin-top: 24px"
    />

    <a-modal
      v-model:open="open"
      title="创建项目"
      :footer="null"
      :closable="!saving"
      :mask-closable="!saving"
      :keyboard="!saving"
    >
      <a-form :model="form" layout="vertical" @finish="submit">
        <a-form-item
          label="项目名称"
          name="projectName"
          :rules="[
            { required: true, whitespace: true, message: '请输入项目名称' },
            { max: 100, message: '最多100个字符' },
          ]"
          ><a-input v-model:value="form.projectName" :maxlength="100"
        /></a-form-item>
        <a-form-item label="项目简介" name="description"
          ><a-textarea v-model:value="form.description" :maxlength="1000" show-count :rows="4"
        /></a-form-item>
        <a-form-item
          ><a-button type="primary" html-type="submit" :loading="saving"
            >创建</a-button
          ></a-form-item
        >
      </a-form>
    </a-modal>
  </section>
</template>

<style scoped>
.query-form {
  gap: 16px 0;
  margin-bottom: 24px;
}
.page-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 32px;
}
h1 {
  margin: 0 0 8px;
  color: #18243b;
  font-size: 28px;
}
.page-toolbar p {
  margin: 0;
  color: #64748b;
}
.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 20px;
}
.project-link {
  min-width: 0;
}
h2 {
  font-size: 20px;
  margin: 18px 0 10px;
  overflow-wrap: anywhere;
  color: #18243b;
}
.project-description {
  color: #64748b;
  line-height: 1.8;
  height: 50px;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.open-project {
  display: flex;
  justify-content: space-between;
  color: #1677ff;
  margin-top: 24px;
  font-size: 13px;
}
@media (max-width: 520px) {
  .page-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
