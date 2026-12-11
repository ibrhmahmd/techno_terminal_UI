import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { authFile, isAllowedRequestUrl, type Role } from '../support/env'
import { captureApi } from '../support/ui'

// UI/UX audit capture for #60. Read-only except the one e2e-prefixed course in the flows test.

const SHOTS = fileURLToPath(new URL('../../docs/ux-audit/shots/', import.meta.url))
const ROLES: Role[] = ['admin', 'system_admin', 'instructor_a']
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900, mobile: false },
  { name: '1024', width: 1024, height: 768, mobile: false },
  { name: '390', width: 390, height: 844, mobile: true },
] as const
const LOCALES = ['en', 'ar'] as const
type Vp = (typeof VIEWPORTS)[number]
type Locale = (typeof LOCALES)[number]

const STATIC_ROUTES = [
  '/dashboard', '/courses', '/groups', '/directory', '/enrollments', '/finance', '/reports', '/staff', '/tasks',
  '/settings', '/notifications', '/competitions', '/certificates', '/capabilities', '/attendance',
]
const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password']

interface Entry { role: string; viewport: string; locale: string; route: string; finalUrl: string; file: string; consoleErrors: string[]; note?: string }

function slug(route: string) {
  return route.replace(/^\//, '').replace(/[/:]+/g, '_').replace(/\d+/g, 'id') || 'root'
}

async function newContext(browser: Browser, role: Role | null, vp: Vp, locale: Locale): Promise<BrowserContext> {
  const ctx = await browser.newContext({
    baseURL: 'http://localhost:5179',
    storageState: role ? authFile(role) : undefined,
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    deviceScaleFactor: 1,
    timezoneId: 'Africa/Cairo',
    locale: locale === 'ar' ? 'ar-EG' : 'en-US',
  })
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  await ctx.addInitScript(([l, d]) => {
    localStorage.setItem('settings-storage', JSON.stringify({ state: { locale: l, direction: d }, version: 0 }))
    localStorage.setItem('i18nextLng', l)
  }, [locale, dir])
  return ctx
}

/** Staging only, and no writes: aborts other origins and every non-GET API call. */
async function guard(ctx: BrowserContext, allowWrites = false) {
  await ctx.route('**/*', (route) => {
    const req = route.request()
    if (!isAllowedRequestUrl(req.url())) return route.abort('blockedbyclient')
    if (!allowWrites && req.method() !== 'GET' && new URL(req.url()).pathname.startsWith('/api/')) return route.abort('blockedbyclient')
    return route.fallback()
  })
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
  await page.waitForTimeout(600)
}

async function shot(page: Page, file: string) {
  mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true })
  await page.screenshot({ path: file, fullPage: true })
}

/** First record id per detail route, looked up with the admin token straight from the API. */
async function discoverDetailRoutes(page: Page): Promise<string[]> {
  const state = JSON.parse(readFileSync(authFile('admin'), 'utf8'))
  const auth = state.origins?.[0]?.localStorage?.find((x: { name: string }) => x.name === 'auth-storage')
  const token = JSON.parse(auth?.value ?? '{}')?.state?.token
  const firstId = async (path: string): Promise<number | null> => {
    const res = await page.request.get(`/api/v1${path}`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok()) return null
    const find = (v: unknown): number | null => {
      if (Array.isArray(v)) { for (const x of v) { const r = find(x); if (r != null) return r } return null }
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>
        if (typeof o.id === 'number') return o.id
        for (const k of ['data', 'items', 'results', 'groups']) if (k in o) { const r = find(o[k]); if (r != null) return r }
        for (const x of Object.values(o)) { const r = find(x); if (r != null) return r }
      }
      return null
    }
    return find(await res.json().catch(() => null))
  }
  const routes: string[] = []
  const add = async (api: string, route: (id: number) => string[]) => {
    const id = await firstId(api)
    if (id != null) routes.push(...route(id))
  }
  await add('/academics/courses', (id) => [`/courses/${id}`])
  await add('/academics/groups/filter', (id) => [`/groups/${id}`])
  await add('/crm/students', (id) => [`/students/${id}`])
  await add('/crm/parents', (id) => [`/parents/${id}`])
  const compId = await firstId('/competitions')
  if (compId != null) {
    routes.push(`/competitions/${compId}`, `/competitions/${compId}/edit`)
    await add(`/teams?competition_id=${compId}`, (id) => [`/teams/${id}`])
  }
  return routes
}

function attachConsole(page: Page, sink: string[]) {
  page.on('console', (m) => { if (m.type() === 'error') sink.push(m.text().slice(0, 300)) })
  page.on('pageerror', (e) => sink.push(`pageerror: ${e.message.slice(0, 300)}`))
}

function writeManifest(key: string, entries: Entry[]) {
  mkdirSync(`${SHOTS}manifest`, { recursive: true })
  writeFileSync(`${SHOTS}manifest/${key}.json`, JSON.stringify(entries, null, 2))
}

for (const role of ROLES) for (const vp of VIEWPORTS) for (const locale of LOCALES) {
  test(`pages ${role} ${vp.name} ${locale}`, async ({ browser }) => {
    const ctx = await newContext(browser, role, vp, locale)
    await guard(ctx)
    const page = await ctx.newPage()
    const errors: string[] = []
    attachConsole(page, errors)
    // UX_ONLY=<regex> re-captures just the matching routes (manifest gets an -only suffix).
    const only = process.env.UX_ONLY ? new RegExp(process.env.UX_ONLY) : null
    const routes = [...STATIC_ROUTES, ...(await discoverDetailRoutes(page))].filter((r) => !only || only.test(r))
    const entries: Entry[] = []
    const base = `${SHOTS}${role}/${vp.name}/${locale}/`
    for (const route of routes) {
      errors.length = 0
      await page.goto(route)
      await settle(page)
      const file = `${base}${slug(route)}.png`
      await shot(page, file)
      entries.push({ role, viewport: vp.name, locale, route, finalUrl: new URL(page.url()).pathname, file: file.replace(SHOTS, ''), consoleErrors: [...errors] })
    }
    if (only) { writeManifest(`${role}-${vp.name}-${locale}-only`, entries); await ctx.close(); return }
    // Navigation chrome that is not visible on a plain page load.
    await page.goto('/dashboard')
    await settle(page)
    if (vp.mobile) {
      const more = page.locator('nav').last().locator('button[aria-expanded]')
      if (await more.count()) {
        await more.first().click()
        await page.waitForTimeout(500)
        await shot(page, `${base}_nav_more_sheet.png`)
        entries.push({ role, viewport: vp.name, locale, route: '(MobileNavSheet open)', finalUrl: '/dashboard', file: `${role}/${vp.name}/${locale}/_nav_more_sheet.png`, consoleErrors: [] })
      }
    }
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.screenshot({ path: `${base}_focus_tab3.png` })
    entries.push({ role, viewport: vp.name, locale, route: '(3x Tab focus ring on /dashboard)', finalUrl: '/dashboard', file: `${role}/${vp.name}/${locale}/_focus_tab3.png`, consoleErrors: [] })
    writeManifest(`${role}-${vp.name}-${locale}`, entries)
    await ctx.close()
  })
}

for (const vp of VIEWPORTS) for (const locale of LOCALES) {
  test(`public ${vp.name} ${locale}`, async ({ browser }) => {
    const ctx = await newContext(browser, null, vp, locale)
    await guard(ctx)
    const page = await ctx.newPage()
    const entries: Entry[] = []
    const base = `${SHOTS}public/${vp.name}/${locale}/`
    for (const route of PUBLIC_ROUTES) {
      const errors: string[] = []
      attachConsole(page, errors)
      await page.goto(route)
      await settle(page)
      await shot(page, `${base}${slug(route)}.png`)
      entries.push({ role: 'public', viewport: vp.name, locale, route, finalUrl: new URL(page.url()).pathname, file: `public/${vp.name}/${locale}/${slug(route)}.png`, consoleErrors: errors })
    }
    // Empty login submit: client-side validation (writes are blocked anyway).
    await page.goto('/login')
    await settle(page)
    await page.locator('form button').last().click({ timeout: 5_000 }).catch(() => {})
    await page.waitForTimeout(800)
    await shot(page, `${base}login_empty_submit.png`)
    entries.push({ role: 'public', viewport: vp.name, locale, route: '/login (empty submit)', finalUrl: '/login', file: `public/${vp.name}/${locale}/login_empty_submit.png`, consoleErrors: [] })
    writeManifest(`public-${vp.name}-${locale}`, entries)
    await ctx.close()
  })
}

const CREATE_BUTTON = /^\s*(\+\s*)?(create|add|new|log|record|register|enroll|invite|issue)\b/i
const FLOW_ROUTES = ['/courses', '/groups', '/directory', '/enrollments', '/finance', '/staff', '/tasks', '/competitions', '/certificates', '/notifications', '/dashboard']

for (const vp of VIEWPORTS.filter((v) => v.name !== '1024')) {
  test(`flows admin ${vp.name} en`, async ({ browser }) => {
    const entries: Entry[] = []
    const base = `${SHOTS}flows/${vp.name}/en/`
    const rel = (f: string) => `flows/${vp.name}/en/${f}`

    // 1) Open each page's primary create dialog, submit it empty. API writes are aborted, so nothing persists.
    const ctx = await newContext(browser, 'admin', vp, 'en')
    await guard(ctx)
    const page = await ctx.newPage()
    for (const route of FLOW_ROUTES) {
      await page.goto(route)
      await settle(page)
      // Skip the global TopNavbar 'New Enrollment' CTA, which navigates away instead of opening a dialog.
      const btn = page.locator('main').getByRole('button', { name: CREATE_BUTTON }).filter({ visible: true }).filter({ hasNotText: /new enrollment/i }).first()
      if (!(await btn.count())) { entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route, finalUrl: route, file: '', consoleErrors: [], note: 'no create button found' }); continue }
      const label = (await btn.innerText()).trim().slice(0, 40)
      if (!(await btn.click({ timeout: 5_000 }).then(() => true, () => false))) { entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route, finalUrl: route, file: '', consoleErrors: [], note: `create button "${label}" not clickable` }); continue }
      await page.waitForTimeout(700)
      await shot(page, `${base}${slug(route)}_dialog.png`)
      entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route, finalUrl: route, file: rel(`${slug(route)}_dialog.png`), consoleErrors: [], note: `opened "${label}"` })
      // Many overlays lack role=dialog (UX-03), so take the last visible submit button on the page.
      const target = page.locator('button[type="submit"]:visible').or(page.getByRole('button', { name: /^\s*(create|save|add|submit|send|record|enroll|register|confirm|issue|log)\b/i }).filter({ visible: true })).last()
      if (await target.count()) {
        await target.click({ timeout: 5_000 }).catch(() => {})
        await page.waitForTimeout(1_000)
        await shot(page, `${base}${slug(route)}_empty_submit.png`)
        entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route, finalUrl: route, file: rel(`${slug(route)}_empty_submit.png`), consoleErrors: [], note: 'empty submit (API writes aborted)' })
      } else entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route, finalUrl: route, file: '', consoleErrors: [], note: 'no visible submit button in the opened overlay' })
      await page.keyboard.press('Escape')
    }
    await ctx.close()

    // 2) One real create + delete-confirm, on an e2e-prefixed course only.
    const wctx = await newContext(browser, 'admin', vp, 'en')
    await guard(wctx, true)
    const wp = await wctx.newPage()
    const name = `e2e-${process.env.E2E_RUN_ID ?? 'local'}-ux-${vp.name}-course`
    // Not ui.createCourse: on mobile the closed MobileNavSheet keeps role=dialog (UX-17), which breaks its dialog lookup.
    await wp.goto('/courses')
    await settle(wp)
    await wp.getByRole('button', { name: 'Create Course' }).filter({ visible: true }).first().click()
    await wp.locator('#name').fill(name)
    await wp.locator('#price_per_level').fill('100')
    await wp.locator('#sessions_per_level').fill('4')
    await wp.locator('#max_levels').fill('1')
    const course = await captureApi<{ id: number }>(wp, 'POST', /\/academics\/courses\/?$/, () =>
      wp.locator('button[type="submit"]:visible').last().click(),
    )
    await wp.waitForTimeout(300)
    await shot(wp, `${base}course_create_success.png`)
    entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route: '/courses', finalUrl: '/courses', file: rel('course_create_success.png'), consoleErrors: [], note: 'success feedback after create' })
    await wp.goto(`/courses/${course.id}`)
    await settle(wp)
    await expect(wp.getByText(name).first()).toBeVisible()
    await wp.getByRole('button', { name: /^(delete|archive)/i }).filter({ visible: true }).first().click()
    await wp.waitForTimeout(500)
    await shot(wp, `${base}course_delete_confirm.png`)
    entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route: `/courses/${course.id}`, finalUrl: '', file: rel('course_delete_confirm.png'), consoleErrors: [], note: 'destructive confirm dialog' })
    await captureApi(wp, 'DELETE', new RegExp(`/academics/courses/${course.id}$`), () =>
      wp.getByRole('alertdialog').getByRole('button', { name: /delete|archive/i }).last().click(),
    )
    await wp.waitForTimeout(500)
    await shot(wp, `${base}course_delete_after.png`)
    entries.push({ role: 'admin', viewport: vp.name, locale: 'en', route: '(after delete)', finalUrl: new URL(wp.url()).pathname, file: rel('course_delete_after.png'), consoleErrors: [], note: 'post-delete feedback' })
    writeManifest(`flows-${vp.name}-en`, entries)
    await wctx.close()
  })
}
