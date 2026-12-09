<script setup lang="ts">
import request from '@/request'
import { watch, computed, onMounted, onBeforeUnmount, reactive, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  getProject as get,
  updateProject as update,
  archiveProject as archive,
} from '@/api/projectController'
import {
  addProjectMember as add,
  removeProjectMember as remove,
  updateProjectMemberRole as role,
} from '@/api/projectMemberController'
import { useLoginStore } from '@/stores/LoginUserStore'
import { apiResult, reportError } from '@/utils/apiResult'

const route = useRoute()
const router = useRouter()
const store = useLoginStore()
const id = Number(route.params.id)
const project = ref<API.ProjectVO>()
const members = ref<API.ProjectMemberVO[]>([])
const loading = ref(false)
const failed = ref(false)
const busy = ref(false)
const editing = ref(false)
const adding = ref(false)
const form = reactive({ projectName: '', description: '' })
const account = reactive({ userAccount: '' })
const canManage = computed(
  () => project.value?.projectRole === 'manager' && project.value?.status === 'active',
)
const memberQuery = reactive({ keyword: '', projectRole: undefined as string | undefined })
const appliedMemberQuery = reactive({ ...memberQuery })
const memberCurrent = ref(1)
const memberPageSize = ref(10)
const memberTotal = ref(0)
const filteredMembers = computed(() => members.value)
const columns = [
  { title: '成员', key: 'userName' },
  { title: '账号', dataIndex: 'userAccount' },
  { title: '项目角色', key: 'projectRole' },
  { title: '操作', key: 'action' },
]

async function load() {
  if (!Number.isSafeInteger(id) || id <= 0) {
    await router.replace({ name: 'not-found' })
    return
  }
  const version = ++requestVersion
  loading.value = true
  failed.value = false
  try {
    const [detail, memberList] = await Promise.all([
      get({ id }),
      request<{
        code: number
        message: string
        data: { records: API.ProjectMemberVO[]; totalRow: number }
      }>('/project/member/list/page', {
        method: 'POST',
        data: {
          projectId: id,
          ...appliedMemberQuery,
          pageNum: memberCurrent.value,
          pageSize: memberPageSize.value,
        },
      }),
    ])
    if (version !== requestVersion) return
    if (detail.data.code === 40101 || memberList.data.code === 40101) {
      project.value = undefined
      members.value = []
      await router.replace({ name: '无权限' })
      return
    }
    project.value = apiResult(detail.data)
    const memberPage = apiResult(memberList.data)
    members.value = memberPage.records
    memberTotal.value = memberPage.totalRow
    memberCurrent.value = Math.min(
      memberCurrent.value,
      Math.max(1, Math.ceil(memberTotal.value / memberPageSize.value)),
    )
  } catch (error) {
    if (version !== requestVersion) return
    project.value = undefined
    members.value = []
    failed.value = true
    reportError(error)
  } finally {
    if (version === requestVersion) loading.value = false
  }
}

async function mutate(operation: () => Promise<unknown>, success: string) {
  if (busy.value) return
  busy.value = true
  try {
    await operation()
    editing.value = false
    adding.value = false
    message.success(success)
    await load()
  } catch (error) {
    reportError(error)
    await load()
  } finally {
    busy.value = false
  }
}

function edit() {
  form.projectName = project.value?.projectName || ''
  form.description = project.value?.description || ''
  editing.value = true
}
function startAdd() {
  account.userAccount = ''
  adding.value = true
}
async function saveProject() {
  await mutate(
    async () =>
      apiResult(
        (await update({ id, projectName: form.projectName.trim(), description: form.description }))
          .data,
      ),
    '项目已更新',
  )
}
async function addMember() {
  await mutate(
    async () =>
      apiResult((await add({ projectId: id, userAccount: account.userAccount.trim() })).data),
    '成员已添加',
  )
}
async function changeRole(member: API.ProjectMemberVO) {
  await mutate(
    async () =>
      apiResult(
        (
          await role({
            projectId: id,
            userId: member.userId,
            projectRole: member.projectRole === 'manager' ? 'member' : 'manager',
          })
        ).data,
      ),
    '角色已更新',
  )
}
async function removeMember(member: API.ProjectMemberVO) {
  await mutate(
    async () => apiResult((await remove({ projectId: id, userId: member.userId })).data),
    '成员已移除',
  )
}
async function archiveProject() {
  await mutate(async () => apiResult((await archive({ id })).data), '项目已归档')
}
let requestVersion = 0
function applyQuery() {
  Object.assign(appliedMemberQuery, memberQuery, { keyword: memberQuery.keyword.trim() })
  if (memberCurrent.value !== 1) {
    memberCurrent.value = 1
  } else {
    void load()
  }
}
watch(
  () => memberQuery.keyword,
  (value, previous) => {
    if (!value.trim() && previous.trim()) applyQuery()
  },
)
watch([() => memberQuery.projectRole, memberPageSize], applyQuery)
watch(memberCurrent, () => {
  void load()
})
onBeforeUnmount(() => {
  requestVersion++
})
onMounted(load)
</script>

<template>
  <section>
    <RouterLink :to="{ name: '我的项目' }" class="back-link">← 返回我的项目</RouterLink>
    <a-spin :spinning="loading">
      <a-result v-if="failed" status="warning" title="项目加载失败"
        ><template #extra><a-button @click="load">重试</a-button></template></a-result
      >
      <template v-else-if="project">
        <div class="project-heading">
          <div>
            <a-space
              ><a-tag :color="project.status === 'active' ? 'blue' : 'default'">{{
                project.status === 'active' ? '进行中' : '已归档'
              }}</a-tag
              ><a-tag class="project-role-tag">{{
                project.projectRole === 'manager' ? '项目经理' : '项目成员'
              }}</a-tag></a-space
            >
            <h1>{{ project.projectName }}</h1>
            <p>{{ project.description || '暂无项目简介' }}</p>
          </div>
          <a-space v-if="canManage" wrap
            ><a-button :disabled="busy" @click="edit">编辑项目</a-button
            ><a-popconfirm
              ok-text="确认"
              cancel-text="取消"
              title="归档后项目保留可读，无法修改资料和成员。确认归档？"
              @confirm="archiveProject"
              ><a-button :disabled="busy" danger>归档项目</a-button></a-popconfirm
            ></a-space
          >
        </div>
        <a-alert
          v-if="project.status === 'archived'"
          type="info"
          message="该项目已归档，当前可查看项目详情和成员。"
          show-icon
          class="archive-note"
        />
        <RouterLink :to="'/projects/' + id + '/documents'"
          ><a-button type="primary" style="margin-bottom: 24px">项目资料</a-button></RouterLink
        >
        <RouterLink :to="'/projects/' + id + '/audit'"
          ><a-button style="margin: 0 0 24px 12px">候选事实审核</a-button></RouterLink
        >
        <RouterLink :to="{ name: '项目对话', params: { id } }"
          ><a-button style="margin: 0 0 24px 12px">项目对话</a-button></RouterLink
        >
        <a-card title="项目成员">
          <template #extra
            ><a-button v-if="canManage" type="primary" :disabled="busy" @click="startAdd"
              >添加成员</a-button
            ></template
          >
          <a-form layout="inline" style="gap: 16px 0; margin-bottom: 24px">
            <a-form-item label="账号或昵称"
              ><a-input v-model:value="memberQuery.keyword" allow-clear
            /></a-form-item>
            <a-form-item label="项目角色"
              ><a-select
                v-model:value="memberQuery.projectRole"
                allow-clear
                placeholder="全部角色"
                style="width: 140px"
                :options="[
                  { label: '项目经理', value: 'manager' },
                  { label: '项目成员', value: 'member' },
                ]"
            /></a-form-item>
            <a-form-item label="每页数量"
              ><a-input-number v-model:value="memberPageSize" :min="1" :max="100" :precision="0"
            /></a-form-item>
            <a-form-item><a-button type="primary" @click="applyQuery">搜索</a-button></a-form-item>
          </a-form>
          <a-table
            row-key="id"
            :columns="columns"
            :data-source="filteredMembers"
            :pagination="{
              total: memberTotal,
              current: memberCurrent,
              pageSize: memberPageSize,
              showSizeChanger: true,
              showQuickJumper: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total: number) => '共 ' + total + ' 位成员',
              onChange: (page: number, size: number) => {
                memberCurrent = page
                memberPageSize = size
              },
            }"
            :scroll="{ x: 620 }"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'userName'"
                ><a-space
                  ><a-avatar :src="record.userAvatar">{{
                    (record.userName || record.userAccount || '?').slice(0, 1)
                  }}</a-avatar
                  ><span
                    >{{ record.userName || record.userAccount
                    }}{{ record.userId === store.loginUser.id ? '（我）' : '' }}</span
                  ></a-space
                ></template
              >
              <template v-else-if="column.key === 'projectRole'"
                ><a-tag :color="record.projectRole === 'manager' ? 'blue' : 'default'">{{
                  record.userId === project.creatorId
                    ? '创建者'
                    : record.projectRole === 'manager'
                      ? '项目经理'
                      : '项目成员'
                }}</a-tag></template
              >
              <template v-else-if="column.key === 'action'">
                <a-space
                  v-if="
                    canManage &&
                    record.userId !== project.creatorId &&
                    (record.projectRole !== 'manager' ||
                      store.loginUser.id === project.creatorId ||
                      record.userId === store.loginUser.id)
                  "
                >
                  <a-popconfirm
                    ok-text="确认"
                    cancel-text="取消"
                    :title="
                      record.projectRole === 'manager'
                        ? '确认将该成员降为普通成员？'
                        : '确认设为项目经理？'
                    "
                    @confirm="changeRole(record)"
                    ><a-button type="link" :disabled="busy">{{
                      record.projectRole === 'manager' ? '设为成员' : '设为经理'
                    }}</a-button></a-popconfirm
                  >
                  <a-popconfirm
                    ok-text="确认"
                    cancel-text="取消"
                    title="移除后该成员将失去项目访问权限，确认移除？"
                    @confirm="removeMember(record)"
                    ><a-button type="link" danger :disabled="busy">移除</a-button></a-popconfirm
                  >
                </a-space>
                <span v-else class="role-note">—</span>
              </template>
            </template>
          </a-table>
          <p class="member-note">创建者受保护。只有创建者可以降级或移除其他项目经理。</p>
        </a-card>
        <a-modal
          v-model:open="editing"
          title="编辑项目"
          :footer="null"
          :closable="!busy"
          :mask-closable="!busy"
          :keyboard="!busy"
        >
          <a-form :model="form" layout="vertical" @finish="saveProject"
            ><a-form-item
              label="项目名称"
              name="projectName"
              :rules="[
                { required: true, whitespace: true, message: '请输入项目名称' },
                { max: 100 },
              ]"
              ><a-input v-model:value="form.projectName" :maxlength="100" /></a-form-item
            ><a-form-item label="项目简介"
              ><a-textarea
                v-model:value="form.description"
                :maxlength="1000"
                show-count
                :rows="4" /></a-form-item
            ><a-form-item
              ><a-button type="primary" html-type="submit" :loading="busy"
                >保存</a-button
              ></a-form-item
            ></a-form
          >
        </a-modal>
        <a-modal
          v-model:open="adding"
          title="添加已有用户"
          :footer="null"
          :closable="!busy"
          :mask-closable="!busy"
          :keyboard="!busy"
        >
          <a-form :model="account" layout="vertical" @finish="addMember"
            ><a-form-item
              label="用户账号"
              name="userAccount"
              extra="新成员默认作为普通成员加入。"
              :rules="[{ required: true, whitespace: true, message: '请输入用户账号' }]"
              ><a-input v-model:value="account.userAccount" :maxlength="256" /></a-form-item
            ><a-form-item
              ><a-button type="primary" html-type="submit" :loading="busy"
                >添加</a-button
              ></a-form-item
            ></a-form
          >
        </a-modal>
      </template>
    </a-spin>
  </section>
</template>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 10px 16px;
  margin-bottom: 24px;
  border: 1px solid #d7e0eb;
  border-radius: 10px;
  background: #fff;
  color: #425b78;
  font-size: 15px;
  font-weight: 500;
  transition:
    background-color 0.18s,
    border-color 0.18s;
}
.back-link:hover {
  background: #f0f5fc;
  border-color: #91b5e2;
}
.back-link:focus-visible {
  outline: 3px solid #91bfff;
  outline-offset: 3px;
}
.project-role-tag {
  margin-inline-end: 0;
  padding-inline: 10px;
  border-color: #cbd5e1;
  border-radius: 6px;
  background: #fff;
  color: #52647b;
}
.project-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 32px;
}
.project-heading > div:first-child {
  min-width: 0;
}
h1 {
  font-size: 30px;
  color: #18243b;
  margin: 14px 0;
  overflow-wrap: anywhere;
}
.project-heading p {
  color: #64748b;
  line-height: 1.8;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.role-note,
.member-note {
  font-size: 13px;
  color: #64748b;
}
.member-note {
  margin: 16px 0 0;
}
.archive-note {
  margin-bottom: 24px;
}
@media (max-width: 640px) {
  .project-heading {
    flex-direction: column;
  }
}
</style>
