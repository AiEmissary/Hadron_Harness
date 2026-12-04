import { describe, expect, it, vi } from 'vitest'
import { generateHostedTextChat } from '../hostedTextChat.js'
import { parseIndependentJob } from '../../../../../../shared/independentJobs.js'
import type { ProviderGenerateInput } from '../openRouterProvider.js'

const deepseek = 'DeepSeek-V4.1-Flash-1017'
const qwen = 'qwen/qwen3.8-27b'
const input: ProviderGenerateInput = {
  requestPolicy: 'single_attempt', modelName: deepseek, userId: 'fixture-owner',
  history: [{ role: 'user', content: 'hidden history fixture' }], userContent: 'Say hello',
}
const noKey = async () => null
const event = (delta: unknown) => 'data: ' + JSON.stringify({ choices: [{ delta }] }) + '\r\n\r\n'
const stream = (text: string) => new Response(text, { headers: { 'content-type': 'text/event-stream' } })

describe('hosted text chat', () => {
  it('streams only plain text through the official anonymous endpoint', async () => {
    const readKey = vi.fn(noKey)
    const emit = vi.fn()
    const fetchChat = vi.fn<typeof fetch>().mockResolvedValue(stream(event({ content: 'Héllo' }) + 'data: [DONE]\r\n\r\n'))
    await expect(generateHostedTextChat('ovhcloud', input, readKey, emit, fetchChat)).resolves.toEqual({ content: 'Héllo' })
    const [url, request] = fetchChat.mock.calls[0]
    expect(url).toBe('https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions')
    expect(request?.redirect).toBe('error')
    expect(request?.headers).not.toHaveProperty('authorization')
    expect(readKey).not.toHaveBeenCalled()
    expect(JSON.parse(request?.body as string)).toEqual({
      model: deepseek, messages: [{ role: 'user', content: 'Say hello' }], stream: true, max_tokens: 2048,
    })
    expect(emit.mock.calls).toEqual([[{ type: 'chunk', part: 'text', delta: 'Héllo' }]])
  })

  it('uses only the owner’s Groq key and makes one request on a rate-limit response', async () => {
    const readKey = vi.fn(async () => 'fixture-groq-key')
    const fetchChat = vi.fn<typeof fetch>().mockResolvedValue(new Response('untrusted provider error text', { status: 429 }))
    await expect(generateHostedTextChat('groq', { ...input, modelName: qwen }, readKey, undefined, fetchChat)).rejects.toThrow('Groq rate limit reached')
    expect(readKey.mock.calls).toEqual([['fixture-owner']])
    expect(fetchChat).toHaveBeenCalledTimes(1)
    expect(fetchChat.mock.calls[0][0]).toBe('https://api.groq.com/openai/v1/chat/completions')
    expect(fetchChat.mock.calls[0][1]?.headers).toHaveProperty('authorization', 'Bearer fixture-groq-key')
  })

  it('rejects provider tool calls without emitting their payload', async () => {
    const emit = vi.fn()
    const fetchChat = vi.fn<typeof fetch>().mockResolvedValue(stream(event({ tool_calls: [
      { function: { name: 'process_launch', arguments: '{}' } },
      { function: { name: 'write_outside_project', arguments: '{}' } },
      { function: { name: 'read_credential', arguments: '{}' } },
    ] })))
    await expect(generateHostedTextChat('ovhcloud', input, noKey, emit, fetchChat)).rejects.toThrow('unsupported reply')
    expect(emit).not.toHaveBeenCalled()
  })

  it('rejects incorrect models, callers with tools, and foreign credentials before any network call', async () => {
    const fetchChat = vi.fn<typeof fetch>()
    for (const change of [{ modelName: 'different-model' }, { requestPolicy: undefined }, { accessToken: 'unrelated-key' }, { tools: [{ name: 'fixture' }] }]) {
      await expect(generateHostedTextChat('ovhcloud', { ...input, ...change } as ProviderGenerateInput, noKey, undefined, fetchChat)).rejects.toThrow('individual text chat')
    }
    expect(fetchChat).not.toHaveBeenCalled()
  })

  it('denies file and tool grants at independent job admission', () => {
    const job = { schemaVersion: 1, id: 'fixture', conversationId: 'chat', anchorMessageId: 'anchor', provider: 'ovhcloud', modelName: deepseek, context: '', task: 'Hello' }
    expect(parseIndependentJob(job)).toEqual(job)
    for (const change of [{ toolMode: 'web' }, { toolMode: 'agent', projectGrantId: 'fixture' }, { images: [] }, { documents: [] }]) {
      expect(() => parseIndependentJob({ ...job, ...change })).toThrow('individual text chat')
    }
  })
})
