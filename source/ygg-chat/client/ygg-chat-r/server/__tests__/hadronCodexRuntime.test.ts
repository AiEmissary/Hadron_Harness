import { expect, it, vi } from 'vitest'
import path from 'node:path'
import { codexBrowserSignInUrl, parseCodexBrowserPrompt } from '../auth/hadronCodexSignIn.js'
import { HADRON_CODEX_JOB_TIMEOUT_MS, CODEX_FAILURE_REASONS, CODEX_DEVICE_URL, CODEX_CONNECTION_ARGS, HADRON_CODEX_VERSION, HadronCodexRuntime, hadronCodexEnvironment, parseCodexDevicePrompt } from '../auth/hadronCodexRuntime.js'
import {admitHadronToolSession} from '../hadronTools/types.js'
const prompt = `Open ${CODEX_DEVICE_URL}\n2. Enter this one-time code (expires in 15 minutes)\n   TEST-CODE\n`
const oauthUrl = 'https://auth.openai.com/oauth/authorize?' + new URLSearchParams({ response_type: 'code', client_id: 'fixture-client',
  redirect_uri: 'http://localhost:1455/auth/callback', state: 'synthetic-state', code_challenge: 'a'.repeat(43), code_challenge_method: 'S256' })
const profile = path.resolve('fixture-hadron-codex')
function fixture() {
  let finish!: (value: { code: number; text: string }) => void
  let connected = false
  const browser = vi.fn(async () => {})
  const run = vi.fn(async (args: string[], options: any) => {
    if (args[0] === '--version') return { code: 0, text: `codex-cli ${HADRON_CODEX_VERSION}` }
    if (args[0] === 'logout') { connected = false; return { code: 0, text: '' } }
    if (args[1] === 'status') return { code: connected ? 0 : 1, text: connected ? 'Logged in using ChatGPT' : 'Not logged in' }
    options.onText?.('private diagnostic\n' + (args.includes('--device-auth') ? prompt : `Open your browser:\n${oauthUrl}\n`))
    return new Promise<{ code: number; text: string }>(resolve => {
      finish = value => { connected = value.code === 0; resolve(value) }
      options.signal.addEventListener('abort', () => resolve({ code: 1, text: '' }), { once: true })
    })
  })
  const runtime = new HadronCodexRuntime({ runtimeDirectory: profile, profileDirectory: profile, openBrowser: browser, run })
  return { runtime, run, browser, finish: () => finish({ code: 0, text: '' }) }
}
it('uses the collaboration deadline for the ChatGPT tool loop',async()=>{
 const {runtime}=fixture(),duration=60*60_000
 runtime.allowedModels.add('fixture-model')
 const timeout=vi.spyOn(AbortSignal,'timeout').mockImplementation(()=>new AbortController().signal)
 const session=admitHadronToolSession({execution:'agent',instructions:'Use fixture tool',deadlineAt:Date.now()+duration,invoke:vi.fn(async()=>({success:true}))})
 const generate=vi.spyOn(runtime as any,'generateText')
  .mockResolvedValueOnce({content:'{"tool":"read_file","arguments":{"path":"fixture.txt"}}'})
  .mockResolvedValueOnce({content:'{"answer":"Finished."}'})
 try{
  await expect(runtime.generate({modelName:'fixture-model',requestPolicy:'single_attempt',history:[],userContent:'Read',hadronToolSession:session})).resolves.toMatchObject({content:'Finished.'})
  expect(timeout).toHaveBeenCalledTimes(1)
  expect(timeout.mock.calls[0][0]).toBeGreaterThan(HADRON_CODEX_JOB_TIMEOUT_MS)
  expect(timeout.mock.calls[0][0]).toBeLessThanOrEqual(duration)
  expect(generate).toHaveBeenCalledTimes(2)
  expect(session.invoke).toHaveBeenCalledTimes(1)
 }finally{await runtime.shutdown();timeout.mockRestore()}
})
it('lets a ChatGPT final report finish after the old nine-and-a-half-minute cutoff',async()=>{
 const {runtime}=fixture(),start=Date.now()
 runtime.allowedModels.add('gpt-6.3-astra')
 const clock=vi.spyOn(Date,'now').mockReturnValue(start+541000)
 const timeout=vi.spyOn(AbortSignal,'timeout').mockImplementation(()=>new AbortController().signal)
 const session=admitHadronToolSession({execution:'agent',instructions:'Summarise the work',toolCutoffAt:start+540000,deadlineAt:start+600000,invoke:vi.fn()})
 vi.spyOn(runtime as any,'generateText').mockImplementation(async input=>{
  expect(JSON.parse(input.userContent).finalAnswerRequired).toBe(true)
  clock.mockReturnValue(start+595000)
  return {content:'{"answer":"Finished the report.","finished":true}'}
 })
 try{
  await expect(runtime.generate({modelName:'gpt-6.3-astra',requestPolicy:'single_attempt',history:[],userContent:'Report',hadronToolSession:session})).resolves.toMatchObject({content:'Finished the report.'})
  expect(timeout).toHaveBeenCalledWith(59000)
  expect(session.invoke).not.toHaveBeenCalled()
 }finally{await runtime.shutdown();timeout.mockRestore();clock.mockRestore()}
})
it('uses a separate home and drops inherited API keys, profiles and Node injection', () => {
  const env = hadronCodexEnvironment(profile, { PATH: 'fixture-path', OPENAI_API_KEY: 'private', CODEX_HOME: 'other', NODE_OPTIONS: 'injected', HTTP_PROXY: 'proxy' })
  expect(env.CODEX_HOME).toBe(path.join(profile, 'codex-runtime'))
  expect(env.PATH).toBe('fixture-path')
  expect(env).not.toHaveProperty('OPENAI_API_KEY'); expect(env).not.toHaveProperty('NODE_OPTIONS'); expect(env).not.toHaveProperty('HTTP_PROXY')
})

function probeFixture(events: unknown[], code = 0) {
  const run = vi.fn(async (args: string[]) => args[0] === '--version' ? { code: 0, text: `codex-cli ${HADRON_CODEX_VERSION}` } :
    args[0] === 'login' ? { code: 0, text: 'Logged in using ChatGPT' } : { code, text: events.map(event => JSON.stringify(event)).join('\n') })
  const diagnostic = vi.fn()
  return { run, diagnostic, runtime: new HadronCodexRuntime({ runtimeDirectory: profile, profileDirectory: profile,
    run, openBrowser: vi.fn(), onTestDiagnostic: diagnostic }) }
}
const answer = { type: 'item.completed', item: { type: 'agent_message', text: 'Hadron connection OK.' } }
const complete = { type: 'turn.completed', usage: {} }
it('runs only the fixed probe in a read-only ephemeral invocation and requires completed output', async () => {
  const f = probeFixture([{ type: 'item.completed', item: { type: 'error', message: 'private startup detail' } }, answer, complete])
  expect(await f.runtime.testConnection()).toEqual({ text: 'Hadron connection OK' })
  expect(f.run.mock.calls[2][0]).toEqual(CODEX_CONNECTION_ARGS)
  expect(CODEX_CONNECTION_ARGS).toContain('read-only'); expect(CODEX_CONNECTION_ARGS).toContain('--ignore-user-config')
  expect(JSON.stringify(f.diagnostic.mock.calls)).not.toContain('private startup detail')
})
it.each([
  ['partial output', [answer], 0],
  ['fatal error', [answer, { type: 'turn.failed', error: { message: 'private error' } }, complete], 0],
  ['unexpected tool', [{ type: 'item.started', item: { type: 'command_execution' } }, answer, complete], 0],
  ['process failure', [answer, complete], 1],
] as const)('rejects %s without retrying or returning raw diagnostics', async (_name, events, code) => {
  const f = probeFixture([...events], code)
  await expect(f.runtime.testConnection()).rejects.toThrow('No automatic retry')
  expect(f.run.mock.calls.filter(call => call[0][0] === 'exec')).toHaveLength(1)
})
it('cancels a probe and waits for its process before logout', async () => {
  const f = probeFixture([])
  let stopped = false
  f.run.mockImplementation(async (args: string[], options?: any) => {
    if (args[0] === '--version') return { code: 0, text: `codex-cli ${HADRON_CODEX_VERSION}` }
    if (args[0] === 'login') return { code: 0, text: 'Logged in using ChatGPT' }
    if (args[0] === 'logout') { expect(stopped).toBe(true); return { code: 0, text: '' } }
    return await new Promise(resolve => options.signal.addEventListener('abort', () => { stopped = true; resolve({ code: 1, text: '' }) }, { once: true }))
  })
  const probe = f.runtime.testConnection().catch(error => error)
  await vi.waitFor(() => expect(f.run.mock.calls.some(call => call[0][0] === 'exec')).toBe(true))
  await expect(f.runtime.testConnection()).rejects.toThrow('Another')
  await f.runtime.disconnect()
  expect(await probe).toBeInstanceOf(Error)
})
it('only accepts the fixed official device page and a labelled code', () => {
  expect(parseCodexDevicePrompt(prompt)).toEqual({ verificationUri: CODEX_DEVICE_URL, userCode: 'TEST-CODE' })
  expect(parseCodexDevicePrompt(prompt.replace(CODEX_DEVICE_URL, 'https://example.invalid/codex/device'))).toBeNull()
  expect(parseCodexDevicePrompt(`${CODEX_DEVICE_URL}\nunlabelled TEST-CODE`)).toBeNull()
})
it('checks local status without opening a browser or starting sign-in', async () => {
  const f = fixture()
  expect(await f.runtime.status()).toMatchObject({ installed: true, connected: false, reason: 'signed_out' })
  expect(f.browser).not.toHaveBeenCalled()
  expect(f.run.mock.calls.map(call => call[0])).toEqual([['--version'], ['login', 'status']])
})
it('starts one official device login, exposes only its prompt, and handles completion', async () => {
  const f = fixture(); f.runtime.startSignIn('device'); f.runtime.startSignIn('device')
  await vi.waitFor(() => expect(f.browser).toHaveBeenCalledOnce())
  expect(f.browser).toHaveBeenCalledWith(CODEX_DEVICE_URL)
  const status = await f.runtime.status()
  expect(status).toMatchObject({ loginState: 'running', device: { userCode: 'TEST-CODE' } })
  expect(JSON.stringify(status)).not.toContain('private diagnostic')
  expect(f.run.mock.calls.filter(call => call[0][1] === '--device-auth')).toHaveLength(1)
  f.finish()
  await vi.waitFor(async () => expect(await f.runtime.status()).toMatchObject({ connected: true, loginState: 'idle' }))
  expect(await f.runtime.status()).not.toHaveProperty('device')
})
it('cancels the owned process before logging out and removes the displayed one-time code', async () => {
  const f = fixture(); f.runtime.startSignIn('device')
  await vi.waitFor(() => expect(f.browser).toHaveBeenCalledOnce())
  await f.runtime.disconnect()
  expect(await f.runtime.status()).toMatchObject({ connected: false, loginState: 'idle' })
  expect(await f.runtime.status()).not.toHaveProperty('device')
  expect(f.run.mock.calls.some(call => call[0][0] === 'logout')).toBe(true)
})

it('joins an in-flight status helper on shutdown and never signs the account out', async () => {
  let complete!: () => void, stopped = false
  const run = vi.fn((_args: string[], options: any) => new Promise<{ code: number | null; text: string }>(resolve => {
    options.signal.addEventListener('abort', () => { stopped = true }, { once: true })
    complete = () => resolve({ code: null, text: '' })
  }))
  const runtime = new HadronCodexRuntime({ runtimeDirectory: profile, profileDirectory: profile, run, openBrowser: vi.fn() })
  const status = runtime.status(); let finished = false
  const shutdown = runtime.shutdown().then(() => { finished = true })
  await Promise.resolve(); expect(stopped).toBe(true); expect(finished).toBe(false)
  expect(runtime.shutdown()).toBe(runtime.shutdown())
  complete(); await shutdown; await status
  expect(finished).toBe(true); expect(run).toHaveBeenCalledOnce()
  runtime.startSignIn(); expect(await runtime.models()).toEqual([])
  await runtime.status(); expect(run).toHaveBeenCalledOnce()
  await expect(runtime.testConnection()).rejects.toThrow('closed')
  expect(run.mock.calls.some(call => call[0][0] === 'logout')).toBe(false)
})

it('shutdown cancels and joins device sign-in without opening a new flow or logging out', async () => {
  const f = fixture(); f.runtime.startSignIn('device')
  await vi.waitFor(() => expect(f.browser).toHaveBeenCalledOnce())
  await f.runtime.shutdown()
  expect(f.run.mock.calls.some(call => call[0][0] === 'logout')).toBe(false)
  const count = f.run.mock.calls.length; f.runtime.startSignIn()
  await f.runtime.openSignInPage(); await f.runtime.status()
  expect(f.run).toHaveBeenCalledTimes(count); expect(f.browser).toHaveBeenCalledOnce()
})

it('defaults to official browser OAuth, keeps its URL host-only, and opens a fallback only on request', async () => {
  const f = fixture(); f.runtime.startSignIn(); f.runtime.startSignIn('device')
  await vi.waitFor(async () => expect(await f.runtime.status()).toMatchObject({ loginState: 'running', loginMethod: 'browser', browserReady: true }))
  expect(f.run.mock.calls.filter(call => call[0][0] === 'login' && call[0][1] !== 'status').map(call => call[0])).toEqual([['login']])
  expect(f.browser).not.toHaveBeenCalled() // The official CLI owns automatic browser launch.
  const status = await f.runtime.status()
  expect(status).not.toHaveProperty('device')
  for (const secret of [oauthUrl, 'synthetic-state', 'fixture-client', 'private diagnostic']) expect(JSON.stringify(status)).not.toContain(secret)
  await f.runtime.openSignInPage(); expect(f.browser).toHaveBeenCalledWith(oauthUrl)
  f.finish()
  await vi.waitFor(async () => expect(await f.runtime.status()).toMatchObject({ connected: true, loginState: 'idle' }))
  expect(await f.runtime.status()).not.toHaveProperty('loginMethod')
  expect(await f.runtime.status()).not.toHaveProperty('browserReady')
  await f.runtime.openSignInPage(); expect(f.browser).toHaveBeenCalledOnce()
})

it('clears cancelled OAuth URLs and ignores a late prompt from the old process', async () => {
  const f = fixture(); f.runtime.startSignIn()
  await vi.waitFor(async () => expect((await f.runtime.status()).browserReady).toBe(true))
  const onText = f.run.mock.calls.find(call => call[0].length === 1 && call[0][0] === 'login')![1].onText
  await f.runtime.cancelSignIn(); onText(`Late prompt\n${oauthUrl}`)
  await f.runtime.openSignInPage()
  expect(f.browser).not.toHaveBeenCalled()
  expect(await f.runtime.status()).toMatchObject({ loginState: 'idle', connected: false })
  expect(await f.runtime.status()).not.toHaveProperty('browserReady')
})

it('reports the chosen failed method without silently falling back to device sign-in', async () => {
  const f = fixture()
  f.run.mockImplementation(async args => args[0] === '--version' ? { code: 0, text: `codex-cli ${HADRON_CODEX_VERSION}` } :
    args[1] === 'status' ? { code: 1, text: 'Not logged in' } : { code: 1, text: 'private failure' })
  f.runtime.startSignIn()
  await vi.waitFor(async () => expect(await f.runtime.status()).toMatchObject({ loginState: 'failed', loginMethod: 'browser' }))
  expect(f.run.mock.calls.some(call => call[0].includes('--device-auth'))).toBe(false)
  f.runtime.startSignIn('device')
  await vi.waitFor(async () => expect(await f.runtime.status()).toMatchObject({ loginState: 'failed', loginMethod: 'device' }))
  expect(JSON.stringify(await f.runtime.status())).not.toContain('private')
  expect(() => f.runtime.startSignIn('unexpected' as any)).toThrow('Unknown')
})

it('only accepts official browser OAuth addresses with PKCE and a loopback callback', () => {
  expect(parseCodexBrowserPrompt(`\x1b[32mOpen\x1b[0m\n${oauthUrl}\n`)).toBe(oauthUrl)
  for (const url of [oauthUrl.replace('auth.openai.com', 'auth.openai.com.evil.invalid'),
    oauthUrl.replace('/oauth/authorize', '/other'), oauthUrl + '#fragment', oauthUrl + '&state=duplicate',
    oauthUrl.replace('http%3A%2F%2Flocalhost%3A1455', 'https%3A%2F%2Fevil.invalid'),
    oauthUrl.replace('S256', 'plain'), oauthUrl.replace('code_challenge=' + 'a'.repeat(43), 'code_challenge=short'),
    oauthUrl.replace('auth.openai.com', 'auth.openai.com@evil.invalid')]) {
    expect(codexBrowserSignInUrl(url)).toBeNull(); expect(parseCodexBrowserPrompt(`Open ${url}\n`)).toBeNull()
  }
  expect(parseCodexBrowserPrompt(prompt)).toBeNull()
})

it('reads account allowance without a model turn, deduplicates checks and avoids work admission slots',async()=>{
 const f=probeFixture([]),rpc=vi.spyOn(f.runtime as any,'readAccountRpc').mockResolvedValue({ordinaryUsageAllowed:true,rateLimits:{primary:{usedPercent:40,resetsAt:1794433200}}})
 const [a,b]=await Promise.all([f.runtime.usage(),f.runtime.usage()])
 expect(a?.windows[0].remainingPercent).toBe(60);expect(b).toEqual(a)
 expect(rpc).toHaveBeenCalledOnce();expect(rpc).toHaveBeenCalledWith('account/rateLimits/read',{excludeResetCreditDetails:true})
 expect(f.run.mock.calls.some(call=>call[0][0]==='exec')).toBe(false)
 await f.runtime.shutdown();expect(await f.runtime.usage()).toBeNull()
})

it.each(['timeout','output_limit'] as const)('reports the bounded %s failure and uses the longer job deadline without retrying',async category=>{
 const diagnostic=vi.fn(),run=vi.fn(async(args:string[],options:any)=>{
  if(args[0]==='--version')return{code:0,text:`codex-cli ${HADRON_CODEX_VERSION}`}
  if(args[0]==='login')return{code:0,text:'Logged in using ChatGPT'}
  expect(options.timeout).toBe(HADRON_CODEX_JOB_TIMEOUT_MS)
  expect(options.timeout).toBe(30 * 60_000)
  return{code:null,text:'private provider detail',category}
 })
 const runtime=new HadronCodexRuntime({runtimeDirectory:profile,profileDirectory:profile,openBrowser:vi.fn(),run,onJobDiagnostic:diagnostic})
 runtime.allowedModels.add('fixture-model')
 await expect(runtime.generate({requestPolicy:'single_attempt',modelName:'fixture-model',history:[],userContent:'Test'} as any)).rejects.toThrow(CODEX_FAILURE_REASONS[category])
 expect(run.mock.calls.filter(([args])=>args[0]==='exec')).toHaveLength(1)
 expect(diagnostic.mock.calls.at(-1)?.[0].category).toBe(category)
 expect(JSON.stringify(diagnostic.mock.calls)).not.toContain('private provider detail')
 await runtime.shutdown()
})

function streamJobFixture(events:unknown[],exitCode=0){
 const diagnostic=vi.fn(),forward=vi.fn(async()=>new Response(events.map(event=>'data: '+JSON.stringify(event)+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}}))
 const run=vi.fn(async(args:string[],options:any)=>{
  if(args[0]==='--version')return{code:0,text:`codex-cli ${HADRON_CODEX_VERSION}`}
  if(args[0]==='login')return{code:0,text:'Logged in using ChatGPT'}
  expect(options.discardOutput).toBe(true)
  const base=JSON.parse(args.find(arg=>arg.startsWith('chatgpt_base_url='))!.slice('chatgpt_base_url='.length))
  try{
   await(await fetch(base+'/backend-api/codex/responses',{method:'POST',headers:{Authorization:'Bearer fixture-private-token','Content-Type':'application/json'},body:JSON.stringify({model:'fixture-model',input:[]})})).text()
   return{code:exitCode,text:''}
  }catch{return{code:1,text:'private CLI failure detail',category:'cancelled'}}
 })
 const runtime=new HadronCodexRuntime({runtimeDirectory:profile,profileDirectory:profile,openBrowser:vi.fn(),run,fetch:forward as typeof fetch,onJobDiagnostic:diagnostic})
 runtime.allowedModels.add('fixture-model')
 return{runtime,run,forward,diagnostic,input:{requestPolicy:'single_attempt' as const,modelName:'fixture-model',history:[],userContent:'Synthetic task'}}
}

it('shares a temporarily unavailable status check and its retry before sending one request per agent', async () => {
 const completed={type:'response.completed',response:{status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Synthetic reply'}]}]}}
 const f=streamJobFixture([completed]),run=f.run.getMockImplementation()!
 let statusChecks=0
 f.run.mockImplementation(async(args,options)=>{
  if(args[0]==='login'&&++statusChecks===1)return{code:null,text:'',category:'timeout'}
  return run(args,options)
 })
 try{
  await expect(Promise.all([f.runtime.generate(f.input),f.runtime.generate({...f.input,userContent:'Second agent'})])).resolves.toEqual([{content:'Synthetic reply'},{content:'Synthetic reply'}])
  expect(statusChecks).toBe(2)
  expect(f.run.mock.calls.filter(([args])=>args[0]==='--version')).toHaveLength(2)
  expect(f.forward).toHaveBeenCalledTimes(2)
  expect(f.diagnostic.mock.calls.map(([item])=>item.requests)).toEqual([1,1])
 }finally{await f.runtime.shutdown()}
})

it.each(['timeout','signed_out'] as const)('reports a pre-request %s without sending a model request',async reason=>{
 const f=streamJobFixture([]),run=f.run.getMockImplementation()!
 f.run.mockImplementation((args,options)=>args[0]==='login'?Promise.resolve(reason==='timeout'?{code:null,text:'',category:'timeout'}:{code:1,text:'Not logged in'}):run(args,options))
 const category=reason==='timeout'?'connection_check':'sign_in_required'
 try{
  await expect(f.runtime.generate(f.input)).rejects.toThrow(CODEX_FAILURE_REASONS[category])
  expect(f.run.mock.calls.filter(([args])=>args[0]==='login')).toHaveLength(reason==='timeout'?2:1)
  expect(f.run.mock.calls.some(([args])=>args[0]==='exec')).toBe(false)
  expect(f.forward).not.toHaveBeenCalled()
  expect(f.diagnostic).toHaveBeenCalledWith(expect.objectContaining({category,stage:'preparing',requests:0}))
 }finally{await f.runtime.shutdown()}
})

it('recovers a dropped model request in a continued tool job without repeating the previous tool',async()=>{
 const complete=(text:string)=>({type:'response.completed',response:{status:'completed',output:[{type:'message',content:[{type:'output_text',text}]}]}})
 const f=streamJobFixture([complete('{"answer":"The continued work is complete.","finished":true}')])
 const tool=complete('{"tool":"powershell","arguments":{"command":"fixture"}}')
 f.forward.mockResolvedValueOnce(new Response('data: '+JSON.stringify(tool)+'\n\n'))
  .mockRejectedValueOnce(new TypeError('private diagnostic',{cause:Object.assign(new Error('reset'),{code:'ECONNRESET'})}))
 const invoke=vi.fn(async()=>({success:true,result:'Existing tool receipt'})),condense=vi.fn()
 const session=admitHadronToolSession({execution:'agent',requireCompletionStatus:true,instructions:'Use the fixture only',invoke,condense})
 try{
  await expect(f.runtime.generate({...f.input,userContent:'Continue from the saved results.',hadronToolSession:session})).resolves.toEqual({content:'The continued work is complete.'})
  expect(f.forward).toHaveBeenCalledTimes(3)
  expect(invoke).toHaveBeenCalledOnce()
  expect(condense).not.toHaveBeenCalled()
  const packets=(f.forward.mock.calls as unknown as [string,RequestInit][]).map(([,options])=>JSON.parse(JSON.parse(String(options.body)).input[0].content))
  expect(packets[2].transcript).toEqual(packets[1].transcript)
  expect(JSON.stringify(packets[2].transcript)).toContain('Existing tool receipt')
  expect(f.diagnostic.mock.calls[1][0]).toMatchObject({category:'network',transportCode:'ECONNRESET',receivedBytes:0})
  expect(f.diagnostic.mock.calls[2][0]).toMatchObject({category:'completed',requests:1})
 }finally{await f.runtime.shutdown()}
})

it('bounds repeated before-response transport recovery to two extra model attempts',async()=>{
 const f=streamJobFixture([])
 f.forward.mockRejectedValue(new TypeError('private diagnostic',{cause:Object.assign(new Error('reset'),{code:'ECONNRESET'})}))
 const invoke=vi.fn(),session=admitHadronToolSession({execution:'agent',instructions:'Use the fixture only',invoke})
 try{
  await expect(f.runtime.generate({...f.input,hadronToolSession:session})).rejects.toThrow('still failed after 2 bounded recovery attempts')
  expect(f.forward).toHaveBeenCalledTimes(3)
  expect(invoke).not.toHaveBeenCalled()
 }finally{await f.runtime.shutdown()}
})

it('delivers a confirmed answer after a large reasoning stream through the real local guard',async()=>{
 const f=streamJobFixture([...Array.from({length:1100},()=>({type:'response.reasoning_summary_text.delta',delta:'r'.repeat(2048)})),{type:'response.completed',response:{status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Completed synthetic report.'}]}]}}])
 try{
  expect(await f.runtime.generate(f.input)).toEqual({content:'Completed synthetic report.'})
  expect(f.diagnostic).toHaveBeenCalledOnce()
  expect(f.diagnostic.mock.calls[0][0]).toMatchObject({exitCode:0,completed:true,category:'completed',lastEvent:'response.completed',outputChars:27})
  expect(f.diagnostic.mock.calls[0][0].receivedBytes).toBeGreaterThan(2_000_000)
  expect(JSON.stringify(f.diagnostic.mock.calls)).not.toContain('Completed synthetic report.')
 }finally{await f.runtime.shutdown()}
})

it('does not turn a confirmed provider response into a successful job when the native worker fails',async()=>{
 const f=streamJobFixture([{type:'response.completed',response:{status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Synthetic answer'}]}]}}],1)
 try{
  await expect(f.runtime.generate(f.input)).rejects.toThrow(CODEX_FAILURE_REASONS.worker)
  expect(f.diagnostic).toHaveBeenCalledOnce()
  expect(f.diagnostic.mock.calls[0][0]).toMatchObject({category:'worker',exitCode:1,completed:false,providerCompleted:true})
  expect(f.forward).toHaveBeenCalledOnce()
 }finally{await f.runtime.shutdown()}
})

it.each([
 ['stream_ended',[{type:'response.output_text.delta',delta:'private partial answer'}]],
 ['context_limit',[{type:'response.failed',response:{error:{code:'context_length_exceeded',message:'private provider detail'}}}]],
 ['usage_limit',[{type:'error',code:'rate_limit_exceeded',message:'private provider detail'}]],
 ['provider_output_limit',[{type:'response.incomplete',response:{incomplete_details:{reason:'max_output_tokens'}}}]],
] as const)('reports %s through the native job boundary, preserving exit facts and never retrying',async(category,events)=>{
 const f=streamJobFixture([...events])
 try{
  await expect(f.runtime.generate(f.input)).rejects.toThrow(CODEX_FAILURE_REASONS[category])
  expect(f.forward).toHaveBeenCalledOnce();expect(f.run.mock.calls.filter(([args])=>args[0]==='exec')).toHaveLength(1)
  expect(f.diagnostic).toHaveBeenCalledOnce()
  expect(f.diagnostic.mock.calls[0][0]).toMatchObject({exitCode:1,completed:false,category,failure:category,captureCategory:'cancelled',requests:1})
  expect(JSON.stringify(f.diagnostic.mock.calls)).not.toMatch(/private|fixture-token|Synthetic task/)
 }finally{await f.runtime.shutdown()}
})
