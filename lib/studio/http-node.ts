import { lookup as dnsLookup, type LookupAddress } from 'node:dns'
import { lookup } from 'node:dns/promises'
import { request as httpRequest, type IncomingHttpHeaders } from 'node:http'
import { request as httpsRequest } from 'node:https'
import type { LookupFunction } from 'node:net'
import type { StudioNodeConfig } from './types'

const TIMEOUT_MS = 20_000
const MAX_BODY_CHARS = 20_000
const MAX_RESPONSE_BYTES = 1_000_000
const MAX_HEADER_COUNT = 20
const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'])
const BLOCKED_HEADERS = new Set([
  'host',
  'content-length',
  'connection',
  'transfer-encoding',
  'upgrade',
  'expect',
])

export type HttpNodeContext = {
  input: string
  last: string
  results: string
}

export type HttpNodeResult = {
  ok: boolean
  status: number | null
  body: string
  error?: string
}

function isPrivateIpv4(host: string): boolean {
  const parts = host.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false
  }
  const [a, b] = parts
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  return false
}

function isPrivateAddress(host: string): boolean {
  const value = host.toLowerCase().replace(/^\[|\]$/g, '')
  if (value.includes(':')) {
    if (value === '::' || value === '::1') return true
    if (value.startsWith('fc') || value.startsWith('fd')) return true
    if (/^fe[89ab]/.test(value)) return true
    if (value.startsWith('::ffff:')) return isPrivateIpv4(value.slice(7))
    return false
  }
  return isPrivateIpv4(value)
}

function isBlockedHostname(host: string): boolean {
  const value = host.toLowerCase().replace(/\.$/, '')
  return (
    value === 'localhost' ||
    value.endsWith('.localhost') ||
    value.endsWith('.local') ||
    value.endsWith('.internal') ||
    value.endsWith('.home.arpa') ||
    value === 'metadata.google.internal'
  )
}

async function assertSafeUrl(raw: string): Promise<URL> {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error('The API URL is not valid. Include the full https:// address.')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Only http and https URLs are supported.')
  }
  if (url.username || url.password) {
    throw new Error('Put credentials in headers, not in the URL.')
  }
  if (isBlockedHostname(url.hostname) || isPrivateAddress(url.hostname)) {
    throw new Error('Private, local, and metadata addresses are blocked for safety.')
  }

  let addresses: Array<{ address: string }>
  try {
    addresses = await lookup(url.hostname, { all: true, verbatim: true })
  } catch {
    throw new Error(`Could not resolve ${url.hostname}.`)
  }
  if (!addresses.length || addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new Error('This host resolves to a private address and is blocked for safety.')
  }
  return url
}

// DNS is re-checked at connect time, inside the socket's own lookup, so the address that
// was validated is the address that is dialled. A host that answers with a public IP
// for the pre-flight check and a private one for the connection (DNS rebinding) is refused.
const pinnedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true, verbatim: true }, (error, addresses) => {
    if (error) {
      callback(error, '', 0)
      return
    }
    const list = addresses as LookupAddress[]
    if (!list.length || list.some((entry) => isPrivateAddress(entry.address))) {
      callback(
        Object.assign(new Error('This host resolves to a private address and is blocked for safety.'), {
          code: 'EBLOCKED',
        }),
        '',
        0
      )
      return
    }
    if (options.all) {
      ;(callback as unknown as (error: null, addresses: LookupAddress[]) => void)(null, list)
      return
    }
    callback(null, list[0].address, list[0].family)
  })
}

type PinnedResponse = {
  status: number
  headers: IncomingHttpHeaders
  /** Null when the body exceeded MAX_RESPONSE_BYTES and was not read. */
  text: string | null
}

function pinnedRequest(
  url: URL,
  init: { method: string; headers: Record<string, string>; body?: string; signal: AbortSignal }
): Promise<PinnedResponse> {
  return new Promise((resolve, reject) => {
    const send = url.protocol === 'https:' ? httpsRequest : httpRequest
    const req = send(
      url,
      { method: init.method, headers: init.headers, lookup: pinnedLookup, signal: init.signal },
      (res) => {
        const status = res.statusCode ?? 0
        const declared = Number(res.headers['content-length'] ?? '0')
        if (
          (status >= 300 && status < 400) ||
          (Number.isFinite(declared) && declared > MAX_RESPONSE_BYTES)
        ) {
          res.destroy()
          resolve({ status, headers: res.headers, text: null })
          return
        }

        const chunks: Buffer[] = []
        let received = 0
        res.on('data', (chunk: Buffer) => {
          received += chunk.length
          if (received > MAX_RESPONSE_BYTES) {
            res.destroy()
            resolve({ status, headers: res.headers, text: null })
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () =>
          resolve({ status, headers: res.headers, text: Buffer.concat(chunks).toString('utf8') })
        )
        res.on('error', reject)
      }
    )
    req.on('error', reject)
    req.end(init.body)
  })
}

function substitute(template: string, context: HttpNodeContext, encode: boolean): string {
  const values: Record<string, string> = {
    '{{input}}': context.input.slice(0, 8_000),
    '{{last}}': context.last.slice(0, 8_000),
    '{{results}}': context.results.slice(0, 8_000),
  }
  let output = template
  for (const [token, value] of Object.entries(values)) {
    output = output.split(token).join(encode ? encodeURIComponent(value) : value)
  }
  return output
}

function parseHeaders(raw: string | undefined): Record<string, string> {
  if (!raw?.trim()) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Headers must be a JSON object, for example {"Authorization":"Bearer …"}.')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Headers must be a JSON object.')
  }
  const headers: Record<string, string> = {}
  const entries = Object.entries(parsed as Record<string, unknown>).slice(0, MAX_HEADER_COUNT)
  for (const [key, value] of entries) {
    if (!/^[A-Za-z0-9-]{1,64}$/.test(key)) continue
    if (BLOCKED_HEADERS.has(key.toLowerCase())) continue
    if (typeof value === 'string') headers[key] = value.slice(0, 2_000)
    else if (typeof value === 'number' || typeof value === 'boolean') headers[key] = String(value)
  }
  return headers
}

export function describeHttpCall(method: string, rawUrl: string): string {
  try {
    const url = new URL(rawUrl)
    return `${method} ${url.origin}${url.pathname}`
  } catch {
    return `${method} ${rawUrl.slice(0, 120)}`
  }
}

export async function runHttpNode(
  config: StudioNodeConfig,
  context: HttpNodeContext,
  signal?: AbortSignal
): Promise<HttpNodeResult> {
  const method = (config.method ?? 'GET').toUpperCase()
  if (!ALLOWED_METHODS.has(method)) {
    return { ok: false, status: null, body: '', error: `Unsupported method ${method}.` }
  }
  if (!config.url?.trim()) {
    return { ok: false, status: null, body: '', error: 'No API URL configured for this node.' }
  }

  let url: URL
  try {
    url = await assertSafeUrl(substitute(config.url.trim(), context, true))
  } catch (error) {
    return {
      ok: false,
      status: null,
      body: '',
      error: error instanceof Error ? error.message : 'Invalid API URL.',
    }
  }

  let headers: Record<string, string>
  try {
    headers = parseHeaders(config.headers ? substitute(config.headers, context, false) : undefined)
  } catch (error) {
    return {
      ok: false,
      status: null,
      body: '',
      error: error instanceof Error ? error.message : 'Invalid headers.',
    }
  }

  const hasBody = !['GET', 'HEAD'].includes(method)
  const body = hasBody && config.requestBody ? substitute(config.requestBody, context, false) : undefined
  if (body && !Object.keys(headers).some((key) => key.toLowerCase() === 'content-type')) {
    headers['Content-Type'] = 'application/json'
  }
  if (!Object.keys(headers).some((key) => key.toLowerCase() === 'accept')) {
    headers.Accept = 'application/json'
  }

  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  const anySignal = (AbortSignal as unknown as { any?: (signals: AbortSignal[]) => AbortSignal }).any
  const combined = signal && anySignal ? anySignal([signal, timeout]) : timeout

  try {
    const response = await pinnedRequest(url, { method, headers, body, signal: combined })

    if (response.status >= 300 && response.status < 400) {
      return {
        ok: false,
        status: response.status,
        body: '',
        error: 'The API tried to redirect. Point the node at the final URL instead.',
      }
    }

    if (response.text === null) {
      return {
        ok: false,
        status: response.status,
        body: '',
        error: 'The response is larger than 1 MB and was not read.',
      }
    }

    const ok = response.status >= 200 && response.status < 300
    return {
      ok,
      status: response.status,
      body: response.text.slice(0, MAX_BODY_CHARS),
      error: ok ? undefined : `API returned HTTP ${response.status}.`,
    }
  } catch (error) {
    const message =
      timeout.aborted || (error instanceof Error && error.name === 'TimeoutError')
        ? 'The API did not respond within 20 seconds.'
        : error instanceof Error
          ? error.message
          : 'The API request failed.'
    return { ok: false, status: null, body: '', error: message }
  }
}
