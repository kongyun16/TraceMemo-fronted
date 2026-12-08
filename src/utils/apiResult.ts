import { message } from 'ant-design-vue'
import axios from 'axios'

export function apiResult<T>(body: { code?: number; data?: T; message?: string }): T {
  if (body.code !== 0 || body.data === undefined) throw new Error(body.message || '操作失败')
  return body.data
}

export function reportError(error: unknown) {
  message.error(
    axios.isAxiosError(error)
      ? '请求失败，请检查服务连接后重试'
      : error instanceof Error
        ? error.message
        : '操作失败',
  )
}
