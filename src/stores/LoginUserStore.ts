import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getLoginUser } from '@/api/userController'
export const useLoginStore = defineStore('loginUser', () => {
  const loginUser = ref<API.LoginUserVO>({})
  async function fetchLoginUser() {
    const { data } = await getLoginUser()
    loginUser.value = data.code === 0 && data.data ? data.data : {}
  }
  function setLoginUser(user: API.LoginUserVO) {
    loginUser.value = user
  }
  return { loginUser, fetchLoginUser, setLoginUser }
})
