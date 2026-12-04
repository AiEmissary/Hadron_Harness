import { hostedChatModels, type HostedChatProvider } from '../../../../../shared/hadronProviders.js'
import {
  attachPartialOutput, type ProviderGenerateInput, type ProviderGenerateOutput, type ProviderStreamEventHandler,
} from './openRouterProvider.js'
import { attachChatErrorCode, parseRetryAfterMs } from './providerErrorFormatter.js'

const endpoints = {
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  ovhcloud: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions',
} as const
const maxResponseSize = 512_000

/** Provider frames are text only and never enter tool dispatch. */
export async function generateHostedTextChat(
  provider: HostedChatProvider,
  input: ProviderGenerateInput,
  readGroqKey: (owner: string) => Promise<string | null>,
  emit?: ProviderStreamEventHandler,
  fetchChat = fetch,
): Promise<ProviderGenerateOutput> {
  const model = hostedChatModels[provider]
  if (input.requestPolicy !== 'single_attempt' || !input.userId || input.modelName !== model.id ||
      input.tools?.length || input.hadronToolSession || input.images?.length || input.accessToken) {
    throw new Error('Hosted models require individual text chat')
  }

  const headers: Record<string, string> = { 'content-type': 'application/json', accept: 'text/event-stream' }
  if (provider === 'groq') {
    const key = await readGroqKey(input.userId)
    if (!key) {
      const userMessage = 'Add a Groq Free plan API key in Settings → Connections.'
      throw attachChatErrorCode(new Error(userMessage), 'credentials_missing', { userMessage })
    }
    headers.authorization = 'Bearer ' + key
  }
  const messages = [
    ...(input.systemPrompt ? [{ role: 'system', content: input.systemPrompt }] : []),
    { role: 'user', content: input.userContent },
  ]
  const body = {
    model: model.id, messages, stream: true,
    ...(provider === 'groq' ? { max_completion_tokens: 2048, reasoning_effort: 'none' } : { max_tokens: 2048 }),
  }
  const response = await fetchChat(endpoints[provider], {
    method: 'POST', redirect: 'error', headers, signal: input.signal, body: JSON.stringify(body),
  })
  if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/event-stream')) {
    await response.body?.cancel().catch(() => {})
    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(response.headers.get('retry-after') ?? undefined)
      const retryAt = new Date(Date.now() + (retryAfterMs ?? NaN))
      const retryTime = retryAfterMs && Number.isFinite(retryAt.getTime()) ? retryAt.toUTCString() : null
      const userMessage = model.providerLabel + ' rate limit reached. ' +
        (retryTime ? 'The provider says to try again after ' + retryTime + '.' : 'Try again later.')
      throw attachChatErrorCode(new Error(userMessage), 'rate_limited', {
        userMessage, status: 429, ...(retryTime ? { resetAt: retryAt.getTime() } : {}),
      })
    }
    if (response.status === 401 || response.status === 403) {
      const userMessage = model.providerLabel + ' rejected the connection. Check Settings → Connections.'
      throw attachChatErrorCode(new Error(userMessage), 'provider_signin_required', { userMessage })
    }
    if (response.status === 404 || response.status === 410) {
      const userMessage = model.label + ' is currently unavailable on ' + model.providerLabel + '.'
      throw attachChatErrorCode(new Error(userMessage), 'model_not_found', { userMessage })
    }
    throw new Error(model.providerLabel + ' could not start a chat response.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = '', content = '', finished = false, received = 0
  const consume = (event: string) => {
    const data = event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n')
    if (!data) return
    if (data.trim() === '[DONE]') { finished = true; return }
    const frame = JSON.parse(data)
    const choice = frame?.choices?.[0]
    if (frame?.error || choice?.delta?.tool_calls?.length || choice?.delta?.function_call || choice?.finish_reason === 'tool_calls') {
      throw new Error('Unexpected hosted chat response')
    }
    const delta = choice?.delta?.content
    if (typeof delta === 'string' && delta) {
      content += delta
      emit?.({ type: 'chunk', part: 'text', delta })
    }
  }
  try {
    while (!finished) {
      input.signal?.throwIfAborted()
      const { value, done } = await reader.read()
      if (done) break
      received += value.byteLength
      if (received > maxResponseSize) throw new Error('Hosted chat response exceeded the size limit')
      const events = (buffer + decoder.decode(value, { stream: true })).split(/\r?\n\r?\n/)
      buffer = events.pop() ?? ''
      for (const event of events) {
        consume(event)
        if (finished) break
      }
    }
    input.signal?.throwIfAborted()
    if (!finished && buffer.trim()) consume(buffer + decoder.decode())
    if (!finished || !content.trim()) throw new Error(model.providerLabel + ' returned an incomplete reply.')
    return { content }
  } catch {
    const error = input.signal?.aborted ? input.signal.reason : new Error(model.providerLabel + ' returned an incomplete or unsupported reply.')
    throw attachPartialOutput(error, { content })
  } finally {
    await reader.cancel().catch(() => {})
  }
}
