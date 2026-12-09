import request from '@/request'
import { apiResult } from '@/utils/apiResult'

export interface ChatSession {
  id: string
  projectId: number
  title: string
  updateTime: string
  activeRun?: string
}
export interface ChatMessage {
  id: number
  sessionId: string
  runId: string
  role: 'USER' | 'ASSISTANT'
  content: string
  status: 'RUNNING' | 'COMPLETED' | 'FAILED' | 'STOPPED'
  sourcesJson?: string
  createTime?: string
}
export interface ChatSource {
  id: number
  subject: string
  attribute: string
  value: string
  sourceSnapshot: string
  version: number
}
export interface SourceSnapshot {
  title: string
  paragraphs: { id: number; paragraphNumber: number; content: string }[]
}
export async function chatCall<T>(url: string, options: object = {}) {
  return apiResult((await request<{ code: number; message: string; data: T }>(url, options)).data)
}
export function createChat(projectId: number, title: string) {
  return chatCall<ChatSession>('/chat/session', { method: 'POST', data: { projectId, title } })
}
export function listChats(projectId?: number) {
  return chatCall<ChatSession[]>('/chat/sessions', { params: { projectId } })
}
export function listMessages(sessionId: string, beforeId?: number) {
  return chatCall<ChatMessage[]>('/chat/messages', { params: { sessionId, beforeId } })
}
export function stopChat(sessionId: string) {
  return chatCall<boolean>('/chat/stop', { method: 'POST', data: { sessionId } })
}

export function getChat(sessionId: string) {
  return chatCall<ChatSession>('/chat/session', { params: { sessionId } })
}
