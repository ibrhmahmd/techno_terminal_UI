import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { client } from '../../api/client'
import { useAuthStore } from '../../store/authStore'

// Real client + real store logout (#36, #37); only the network adapter is fake.
type Handler = (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>
let handlers: Record<string, Handler>
let calls: string[]

function ok(config: InternalAxiosRequestConfig, data: unknown = {}): Promise<AxiosResponse> {
  return Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config })
}
function unauthorized(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const response = { data: { detail: 'expired' }, status: 401, statusText: '', headers: {}, config }
  return Promise.reject(new AxiosError('401', 'ERR_BAD_REQUEST', config, null, response))
}

let replace: ReturnType<typeof vi.fn>
const originalAdapter = client.defaults.adapter

beforeEach(() => {
  calls = []
  handlers = {}
  client.defaults.adapter = (config) => {
    const key = `${config.url} ${config.headers.Authorization ?? ''}`.trim()
    calls.push(key)
    return (handlers[config.url ?? ''] ?? unauthorized)(config)
  }
  replace = vi.fn()
  vi.stubGlobal('location', { ...window.location, replace })
  useAuthStore.setState({ token: 'old-access', refreshToken: 'old-refresh', user: null, isAuthenticated: true })
})

afterEach(() => {
  client.defaults.adapter = originalAdapter
  vi.unstubAllGlobals()
})

describe('expired session logs out cleanly (#36)', () => {
  it('refresh fails → store cleared, redirected, original request rejects', async () => {
    handlers['/groups'] = unauthorized
    handlers['/auth/refresh'] = unauthorized
    handlers['/auth/logout'] = unauthorized

    await expect(client.get('/groups')).rejects.toBeTruthy()

    expect(useAuthStore.getState()).toMatchObject({ token: null, refreshToken: null, isAuthenticated: false })
    expect(replace).toHaveBeenCalledWith('/login')
    expect(calls.filter((c) => c.startsWith('/auth/refresh'))).toHaveLength(1)
    expect(calls.filter((c) => c.startsWith('/auth/logout'))).toHaveLength(1)
  })

  it('queued requests reject instead of hanging when the refresh fails', async () => {
    let failRefresh!: () => void
    handlers['/auth/refresh'] = (config) =>
      new Promise((_, reject) => {
        failRefresh = () => unauthorized(config).catch(reject)
      })

    const first = client.get('/groups')
    await vi.waitFor(() => expect(calls.some((c) => c.startsWith('/auth/refresh'))).toBe(true))
    const queued = client.get('/students')
    await vi.waitFor(() => expect(calls.some((c) => c.startsWith('/students'))).toBe(true))
    failRefresh()

    await expect(first).rejects.toBeTruthy()
    await expect(queued).rejects.toBeTruthy()
    expect(calls.filter((c) => c.startsWith('/students'))).toHaveLength(1)
  })

  it('no refresh token + 401 → exactly one logout call, then redirect', async () => {
    useAuthStore.setState({ refreshToken: null })

    await expect(client.get('/groups')).rejects.toBeTruthy()

    expect(calls.filter((c) => c.startsWith('/auth/logout'))).toHaveLength(1)
    expect(calls.some((c) => c.startsWith('/auth/refresh'))).toBe(false)
    expect(replace).toHaveBeenCalledWith('/login')
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })
})

describe('two tabs refreshing at once (#37)', () => {
  it('refresh fails but another tab rotated the token → retry with the new token, no logout', async () => {
    handlers['/groups'] = (config) =>
      config.headers.Authorization === 'Bearer tab2-access' ? ok(config, { id: 1 }) : unauthorized(config)
    handlers['/auth/refresh'] = (config) => {
      // the other tab's rotation lands via storage sync while ours is in flight
      useAuthStore.setState({ token: 'tab2-access', refreshToken: 'tab2-refresh' })
      return unauthorized(config)
    }

    const res = await client.get('/groups')

    expect(res.data).toEqual({ id: 1 })
    expect(calls.some((c) => c.startsWith('/auth/logout'))).toBe(false)
    expect(replace).not.toHaveBeenCalled()
    expect(useAuthStore.getState()).toMatchObject({ token: 'tab2-access', isAuthenticated: true })
  })

  it('refresh fails and the token is unchanged → logout', async () => {
    await expect(client.get('/groups')).rejects.toBeTruthy()
    expect(calls.filter((c) => c.startsWith('/auth/logout'))).toHaveLength(1)
    expect(replace).toHaveBeenCalledWith('/login')
  })
})
