<template>
  <div id="userManagePage">
    <!-- 搜索表单 -->
    <a-form layout="inline" :model="searchParams" @finish="doSearch">
      <a-form-item label="账号">
        <a-input v-model:value="searchParams.userAccount" placeholder="输入账号" allow-clear />
      </a-form-item>
      <a-form-item label="用户名">
        <a-input v-model:value="searchParams.userName" placeholder="输入用户名" allow-clear />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" html-type="submit">搜索</a-button>
      </a-form-item>
    </a-form>
    <a-divider />
    <!-- 表格 -->
  </div>

  <a-table
    row-key="id"
    :columns="columns"
    :data-source="data"
    :pagination="pagination"
    @change="doTableChange"
  >
    <template #headerCell="{ column }">
      <template v-if="column.key === 'name'">
        <span>
          <smile-outlined />
          Name
        </span>
      </template>
    </template>

    <template #bodyCell="{ column, record }">
      <template v-if="column.dataIndex === 'userAvatar'">
        <a-image :src="record.userAvatar" :width="120" />
      </template>
      <template v-else-if="column.dataIndex === 'userRole'">
        <div v-if="record.userRole === 'admin'">
          <a-tag color="green">管理员</a-tag>
        </div>
        <div v-else>
          <a-tag color="blue">普通用户</a-tag>
        </div>
      </template>
      <template v-else-if="column.dataIndex === 'createTime'">
        {{ formatDate(record.createTime) }}
      </template>
      <template v-else-if="column.key === 'action'">
        <a-button type="link" @click="openEdit(record)">编辑</a-button>
        <a-button danger @click="doDelete(record.id)">删除</a-button>
      </template>
    </template>
  </a-table>
  <a-modal
    :open="!!editingUser"
    title="编辑用户信息"
    :footer="null"
    :closable="!savingUser"
    :mask-closable="!savingUser"
    :keyboard="!savingUser"
    @cancel="editingUser = undefined"
  >
    <UserProfileForm
      v-if="editingUser"
      :key="editVersion"
      :user="editingUser"
      :saving="savingUser"
      admin
      @save="saveUser"
    />
  </a-modal>
</template>
<script lang="ts" setup>
import { deleteUser, listUserVoByPage, updateUser } from '@/api/userController'
import UserProfileForm from '@/components/UserProfileForm.vue'
import type { UserProfile } from '@/types/user'
import { useLoginStore } from '@/stores/LoginUserStore'
import { useRouter } from 'vue-router'
const formatDate = (value?: string) => (value ? new Date(value).toLocaleString('zh-CN') : '—')
import { SmileOutlined } from '@ant-design/icons-vue'
import { message, type TablePaginationConfig } from 'ant-design-vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
const columns = [
  {
    title: 'id',
    dataIndex: 'id',
  },
  {
    title: '账号',
    dataIndex: 'userAccount',
  },
  {
    title: '用户名',
    dataIndex: 'userName',
  },
  {
    title: '头像',
    dataIndex: 'userAvatar',
  },
  {
    title: '简介',
    dataIndex: 'userProfile',
  },
  {
    title: '用户角色',
    dataIndex: 'userRole',
  },
  {
    title: '创建时间',
    dataIndex: 'createTime',
  },
  {
    title: '操作',
    key: 'action',
  },
]
//数据
const data = ref<API.UserVO[]>([])
const total = ref(0)
const editingUser = ref<API.UserVO>()
const editVersion = ref(0)
const savingUser = ref(false)
const loginStore = useLoginStore()
const router = useRouter()

function openEdit(user: API.UserVO) {
  editingUser.value = { ...user }
  editVersion.value++
}

async function saveUser(values: UserProfile & { userRole?: string }) {
  if (savingUser.value || !editingUser.value?.id) return
  savingUser.value = true
  const id = editingUser.value.id
  try {
    const { data: result } = await updateUser({ id, ...values })
    if (result.code !== 0 || result.data !== true) {
      message.error(result.message || '保存失败，请重试')
      return
    }
    if (loginStore.loginUser.id === id) {
      loginStore.setLoginUser({ ...loginStore.loginUser, ...values })
    }
    editingUser.value = undefined
    message.success('用户信息已保存')
    if (loginStore.loginUser.userRole !== 'admin') {
      await router.replace({ name: 'home' })
      return
    }
    await fetchData()
  } catch {
    message.error('保存请求失败，请稍后重试')
  } finally {
    savingUser.value = false
  }
}
//搜索条件
const searchParams = reactive<API.UserQueryRequest>({
  pageNum: 1,
  pageSize: 5,
})
//获取数据
let latestRequest = 0
const fetchData = async () => {
  const requestId = ++latestRequest
  try {
    const res = await listUserVoByPage({
      ...searchParams,
      userAccount: searchParams.userAccount?.trim() || undefined,
      userName: searchParams.userName?.trim() || undefined,
    })
    if (requestId !== latestRequest) return
    if (res.data.data) {
      data.value = res.data.data.records ?? []
      total.value = res.data.data.totalRow ?? 0
    } else {
      message.error('获取信息失败' + res.data.message)
    }
  } catch {
    if (requestId === latestRequest) message.error('获取信息失败，请稍后重试')
  }
}
const pagination = computed(() => {
  return {
    current: searchParams.pageNum ?? 1,
    pageSize: searchParams.pageSize ?? 5,
    total: total.value,
    showSizeChanger: true,
    showTotal: (total: number) => `共${total}条`,
  }
})

//表格变化处理
const doTableChange = (page: TablePaginationConfig) => {
  searchParams.pageNum = page.current
  searchParams.pageSize = page.pageSize
  fetchData()
}
// 获取数据
const doSearch = () => {
  // 重置页码
  searchParams.pageNum = 1
  fetchData()
}

// 点击清除按钮或手动删空任一条件时，按剩余条件重新查询。
watch(
  () => [searchParams.userAccount, searchParams.userName],
  (values, previous) => {
    const cleared = values.some((value, index) => !value?.trim() && previous[index]?.trim())
    if (cleared) doSearch()
  },
)
//删除数据
const doDelete = async (id: API.DeleteRequest['id']) => {
  if (!id) return
  const res = await deleteUser({ id })
  if (res.data.code === 0 && res.data.data === true) {
    message.success('删除成功')
    //刷新数据
    fetchData()
  } else {
    message.error('删除失败')
  }
}

onMounted(() => {
  fetchData()
})
</script>
