import runtime from '../../vendor/codex/package.json' with { type: 'json' }

export const HADRON_CODEX_VERSION = runtime.dependencies['@openai/codex']
