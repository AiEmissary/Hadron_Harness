export const hostedChatModels = {
  groq: { id: 'qwen/qwen3.8-27b', label: 'Qwen3.8 27B', providerLabel: 'Groq' },
  ovhcloud: { id: 'DeepSeek-V4.1-Flash-1017', label: 'DeepSeek V4.1 Flash', providerLabel: 'OVHcloud' },
} as const

export type HostedChatProvider = keyof typeof hostedChatModels
export type SubscriptionProvider = 'openaichatgpt' | 'claudecode'
export type HadronProvider = SubscriptionProvider | HostedChatProvider

export const isHostedChatProvider = (value: unknown): value is HostedChatProvider => value === 'groq' || value === 'ovhcloud'
export const isSubscriptionProvider = (value: unknown): value is SubscriptionProvider => value === 'openaichatgpt' || value === 'claudecode'
export const isHadronProvider = (value: unknown): value is HadronProvider => isSubscriptionProvider(value) || isHostedChatProvider(value)
export const hadronProviderLabel = (value: HadronProvider): string =>
  isHostedChatProvider(value) ? hostedChatModels[value].providerLabel : value === 'openaichatgpt' ? 'ChatGPT' : 'Claude subscription'

export interface HadronModelAdmission { allowedModels: ReadonlySet<string>; admitModel?(provider: HadronProvider, model: string): boolean }
export const admittedHadronModel = (host: HadronModelAdmission, provider: HadronProvider, model: string): boolean =>
  host.admitModel ? host.admitModel(provider, model) : provider === 'openaichatgpt' && host.allowedModels.has(model)
