import axios from 'axios'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
  withCredentials: true,
})
request.interceptors.response.use((response) => {
  if (
    response.data?.code === 40100 &&
    !response.config.url?.includes('/user/get/login') &&
    !window.location.pathname.startsWith('/user/login') &&
    !window.location.pathname.startsWith('/user/register')
  ) {
    const redirect = window.location.pathname + window.location.search
    window.location.assign('/user/login?redirect=' + encodeURIComponent(redirect))
  }
  return response
})
export default request
