/** POST 请求体承载长提示词；按 SSE 行协议解析流，不依赖网络分块边界。 */
export async function readPostSse(
  url: string,
  body: unknown,
  signal: AbortSignal,
  onEvent: (event: string, data: string) => void,
) {
  const response = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    signal,
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`回答请求失败（HTTP ${response.status}）`)
  if (!response.headers.get('content-type')?.includes('text/event-stream') || !response.body)
    throw new Error('回答接口未返回事件流，请检查登录状态')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = '',
    event = 'message',
    data: string[] = [],
    done = false
  function line(value: string) {
    if (!value) {
      if (data.length) {
        if (event === 'done' || event === 'business-error') done = true
        onEvent(event, data.join('\n'))
      }
      event = 'message'
      data = []
    } else if (value.startsWith('event:')) event = value.slice(6).replace(/^ /, '')
    else if (value.startsWith('data:')) data.push(value.slice(5).replace(/^ /, ''))
  }
  try {
    while (!done) {
      const chunk = await reader.read()
      buffer += decoder.decode(chunk.value, { stream: !chunk.done })
      let match: RegExpExecArray | null
      while ((match = /\r\n|\r|\n/.exec(buffer))) {
        // CRLF 可能跨越两个网络分块。
        if (match[0] === '\r' && match.index === buffer.length - 1 && !chunk.done) break
        line(buffer.slice(0, match.index))
        buffer = buffer.slice(match.index + match[0].length)
        if (done) break
      }
      if (chunk.done) break
    }
    if (!done && !signal.aborted) throw new Error('连接已中断，可重新提问')
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
