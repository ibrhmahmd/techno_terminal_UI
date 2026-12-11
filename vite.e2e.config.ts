import { lookup, type LookupAddress, type LookupOptions } from 'node:dns'
import { Agent } from 'node:https'
import { defineConfig, loadEnv, mergeConfig } from 'vite'
import base from './vite.config'
import { apiTarget, assertNoApiBaseOverride } from './e2e/support/env'

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void

// The suite fires many parallel API calls; a weak resolver (e.g. a phone hotspot) answers some
// lookups with EAI_AGAIN, which the proxy turns into 502s. Resolve each host once per server run
// (retrying transient failures) and reuse connections.
const resolved = new Map<string, LookupAddress[]>()
function cachedLookup(hostname: string, options: LookupOptions, callback: LookupCallback, attempt = 0): void {
  const reply = (all: LookupAddress[]) =>
    options.all ? callback(null, all) : callback(null, all[0].address, all[0].family)
  const hit = resolved.get(hostname)
  // net.connect expects an async lookup; a synchronous reply fires connect errors before the proxy listens.
  if (hit) return void process.nextTick(reply, hit)
  lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err?.code === 'EAI_AGAIN' && attempt < 5) {
      setTimeout(() => cachedLookup(hostname, options, callback, attempt + 1), 200 * (attempt + 1))
      return
    }
    if (err) return callback(err, '')
    resolved.set(hostname, addresses)
    reply(addresses)
  })
}
const agent = new Agent({ keepAlive: true, lookup: cachedLookup as never })

// Same as vite.config.ts, but /api goes to staging (guarded) instead of production.
export default defineConfig((env) => {
  assertNoApiBaseOverride(loadEnv(env.mode, process.cwd(), ''), process.env)
  return mergeConfig(
    base,
    defineConfig({
      // Always same-origin, so every API call goes through the guarded proxy below.
      define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('') },
      server: { proxy: { '/api': { target: apiTarget(), changeOrigin: true, secure: true, agent } } },
    }),
  )
})
