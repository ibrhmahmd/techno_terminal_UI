import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test, type Browser, type Page } from '@playwright/test'
import { authFile, isAllowedRequestUrl } from '../support/env'

// Gap-closing captures for #60: states the static page capture could not reach.
// Read-only: every non-GET API call is aborted, so clicks that would mutate only surface the app's error handling.

const OUT = fileURLToPath(new URL('../../docs/ux-audit/shots/gaps/', import.meta.url))
const log: { step: string; file?: string; note: string }[] = []

async function open(browser: Browser, width: number, locale: 'en' | 'ar', opts: { delayApi?: RegExp } = {}) {
  const mobile = width < 1024
  const ctx = await browser.newContext({
    baseURL: 'http://localhost:5179', storageState: authFile('admin'),
    viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1, timezoneId: 'Africa/Cairo',
  })
  await ctx.addInitScript(([l, d]) => {
    localStorage.setItem('settings-storage', JSON.stringify({ state: { locale: l, direction: d }, version: 0 }))
    localStorage.setItem('i18nextLng', l)
  }, [locale, locale === 'ar' ? 'rtl' : 'ltr'])
  await ctx.route('**/*', async (route) => {
    const req = route.request()
    if (!isAllowedRequestUrl(req.url())) return route.abort('blockedbyclient')
    const isApi = new URL(req.url()).pathname.startsWith('/api/')
    if (isApi && req.method() !== 'GET') return route.abort('blockedbyclient')
    if (opts.delayApi?.test(req.url())) await new Promise((r) => setTimeout(r, 6_000))
    return route.fallback()
  })
  return { ctx, page: await ctx.newPage() }
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
  await page.waitForTimeout(800)
}

async function snap(page: Page, name: string, note: string) {
  mkdirSync(OUT, { recursive: true })
  await page.screenshot({ path: `${OUT}${name}.png` })
  log.push({ step: name, file: `gaps/${name}.png`, note })
}

async function step(name: string, fn: () => Promise<void>) {
  try { await fn() } catch (e) { log.push({ step: name, note: `FAILED: ${(e as Error).message.split('\n')[0].slice(0, 200)}` }) }
}

async function firstId(page: Page, path: string): Promise<number | null> {
  const res = await page.request.get(`/api/v1${path}`, { headers: { Authorization: `Bearer ${await page.evaluate(() => JSON.parse(localStorage.getItem('auth-storage') ?? '{}')?.state?.token)}` } })
  const body = await res.json().catch(() => null)
  const find = (v: unknown): number | null => {
    if (Array.isArray(v)) { for (const x of v) { const r = find(x); if (r != null) return r } return null }
    if (v && typeof v === 'object') { const o = v as Record<string, unknown>; if (typeof o.id === 'number') return o.id; for (const x of Object.values(o)) { const r = find(x); if (r != null) return r } }
    return null
  }
  return find(body)
}

test('gaps', async ({ browser }) => {
  test.setTimeout(20 * 60_000)

  // UX-34: sticky headers after scrolling.
  for (const width of [1440, 390]) {
    const { ctx, page } = await open(browser, width, 'en')
    await page.goto('/dashboard'); await settle(page)
    const studentId = await firstId(page, '/crm/students')
    for (const route of ['/finance', '/directory', `/students/${studentId}`, '/groups']) {
      await step(`sticky ${route} ${width}`, async () => {
        await page.goto(route); await settle(page)
        await page.mouse.wheel(0, 700); await page.waitForTimeout(600)
        await snap(page, `ux34_sticky_${route.split('/')[1]}_${width}`, `UX-34 ${route} at ${width} after scrolling 700px (viewport shot)`)
      })
    }
    await ctx.close()
  }

  // UX-05 / UX-06 / UX-12 / UX-02 in Arabic and English.
  for (const locale of ['ar', 'en'] as const) {
    const { ctx, page } = await open(browser, 1440, locale)
    await page.goto('/dashboard'); await settle(page)
    const groupId = await firstId(page, '/academics/groups/filter')
    const compId = await firstId(page, '/competitions')

    await step(`toggles notifications ${locale}`, async () => {
      await page.goto('/notifications'); await settle(page)
      await snap(page, `ux05_notifications_toggles_${locale}`, 'UX-05 AdminSettingsTab toggles (on and off states)')
      // A toggle click fires a PUT, which is aborted here, so this shows the error toast and how long it stays.
      await page.locator('label:has(input[type="checkbox"].peer)').first().click()
      await page.waitForTimeout(400)
      await snap(page, `ux12_error_toast_t0_${locale}`, 'UX-12 error toast right after a failed toggle (write aborted by the audit)')
      await page.waitForTimeout(3_200)
      await snap(page, `ux12_error_toast_t3s_${locale}`, 'UX-12 same view ~3.6s later: is the error toast already gone?')
    })

    await step(`add session toggle ${locale}`, async () => {
      await page.goto(`/groups/${groupId}`); await settle(page)
      await page.getByRole('button', { name: locale === 'en' ? /add session/i : /سيشن|جلسة|حصة/ }).filter({ visible: true }).first().click()
      await page.waitForTimeout(600)
      const sw = page.getByRole('switch').first()
      await snap(page, `ux05_add_session_switch_off_${locale}`, 'UX-05 AddSessionDialog substitute switch, off')
      await sw.click(); await page.waitForTimeout(500)
      await snap(page, `ux05_add_session_switch_on_${locale}`, 'UX-05 AddSessionDialog substitute switch, on')
      writeFileSync(`${OUT}aria_add_session_dialog_${locale}.txt`, await page.getByRole('dialog').last().ariaSnapshot())
      log.push({ step: 'aria add session', file: `gaps/aria_add_session_dialog_${locale}.txt`, note: 'UX-10/UX-03 accessibility tree of AddSessionDialog' })
    })

    await step(`login password eye ${locale}`, async () => {
      const anon = await browser.newContext({ baseURL: 'http://localhost:5179', viewport: { width: 1440, height: 900 } })
      await anon.addInitScript(([l, d]) => { localStorage.setItem('settings-storage', JSON.stringify({ state: { locale: l, direction: d }, version: 0 })); localStorage.setItem('i18nextLng', l) }, [locale, locale === 'ar' ? 'rtl' : 'ltr'])
      await anon.route('**/*', (r) => (isAllowedRequestUrl(r.request().url()) && r.request().method() === 'GET') ? r.fallback() : r.abort())
      const p = await anon.newPage()
      await p.goto('/login'); await settle(p)
      await p.locator('input[type="password"]').fill('a-long-password-value-123')
      await snap(p, `ux06_login_password_eye_${locale}`, 'UX-06 password eye adornment position with a typed value')
      await anon.close()
    })

    await step(`team remove member ${locale}`, async () => {
      const teamId = await firstId(page, `/teams?competition_id=${compId}`)
      await page.goto(`/teams/${teamId}`); await settle(page)
      const remove = page.locator('button:has(span:text-is("person_remove"))').first()
      if (!(await remove.count())) { log.push({ step: 'team remove', note: 'no member rows on the first team' }); return }
      await snap(page, `ux02_team_before_remove_${locale}`, 'UX-02 team detail before clicking remove member')
      await remove.click(); await page.waitForTimeout(700)
      await snap(page, `ux02_team_after_remove_click_${locale}`, 'UX-02 right after clicking remove member: no confirmation dialog, the DELETE fires (aborted by the audit)')
    })
    await ctx.close()
  }

  // UX-03 / UX-57: what a phone user actually sees when opening dialogs and drawers.
  {
    const { ctx, page } = await open(browser, 390, 'en')
    for (const [route, name] of [['/courses', /create course/i], ['/groups', /create group/i], ['/competitions', /create competition/i], ['/tasks', /new task/i], ['/staff', /add|create|new/i]] as const) {
      await step(`mobile dialog ${route}`, async () => {
        await page.goto(route); await settle(page)
        await page.locator('main').getByRole('button', { name }).filter({ visible: true }).filter({ hasNotText: /new enrollment/i }).first().click({ timeout: 8_000 })
        await page.waitForTimeout(800)
        await snap(page, `ux03_mobile_dialog_${route.slice(1)}`, `UX-03/UX-57 ${route} create dialog at 390 (viewport only)`)
        await page.keyboard.press('Escape')
      })
    }
    await step('mobile task drawer', async () => {
      await page.goto('/tasks'); await settle(page)
      await page.locator('main [role="button"], main tr, main li').filter({ hasText: /\w{3,}/ }).nth(1).click({ timeout: 8_000 })
      await page.waitForTimeout(800)
      await snap(page, 'ux03_mobile_task_drawer', 'UX-03 TaskDetailDrawer at 390: backdrop z-40 vs BottomNav z-50')
    })
    writeFileSync(`${OUT}aria_mobile_nav.txt`, await page.locator('body').ariaSnapshot())
    log.push({ step: 'aria mobile body', file: 'gaps/aria_mobile_nav.txt', note: 'UX-17 accessibility tree at 390 with the More sheet closed' })
    await ctx.close()
  }

  // UX-18 accessibility tree of the desktop sidebar; UX-08 lg spinner with a slowed payments API.
  {
    const { ctx, page } = await open(browser, 1440, 'en', { delayApi: /\/payments/ })
    await page.goto('/dashboard'); await settle(page)
    writeFileSync(`${OUT}aria_sidebar.txt`, await page.locator('aside, nav').first().ariaSnapshot())
    log.push({ step: 'aria sidebar', file: 'gaps/aria_sidebar.txt', note: 'UX-18 desktop sidebar accessibility tree' })
    await step('lg spinner', async () => {
      const studentId = await firstId(page, '/crm/students')
      await page.goto(`/students/${studentId}`); await settle(page)
      await page.getByRole('tab', { name: /payments/i }).or(page.getByRole('button', { name: /payments/i })).first().click()
      await page.waitForTimeout(1_000)
      await snap(page, 'ux08_payments_loading_lg_spinner', 'UX-08 Payments tab while its API is delayed 6s: is the lg spinner visible?')
    })
    await ctx.close()
  }

  writeFileSync(`${OUT}gaps-log.json`, JSON.stringify(log, null, 2))
})
