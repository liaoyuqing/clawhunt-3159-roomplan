import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { chromium } from 'playwright-core'

const DIST = process.env.APP_DIST
const OUT = process.env.SHOT_DIR
const LOG = process.env.FACT_LOG
if (!DIST || !OUT || !LOG) throw new Error('APP_DIST, SHOT_DIR and FACT_LOG are required')

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' }

function serve(root) {
  const server = http.createServer((req, res) => {
    const raw = req.url || '/'
    const pathname = raw.split('?')[0].split('#')[0]
    let file = path.join(root, decodeURIComponent(pathname))
    if (!file.startsWith(root)) { res.statusCode = 403; res.end(); return }
    if (pathname === '/' || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html')
    res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream')
    fs.createReadStream(file).pipe(res)
  })
  return new Promise((resolve) => server.listen(0, () => resolve(server)))
}

function findBrowser() {
  if (process.env.CAPTURE_BROWSER && fs.existsSync(process.env.CAPTURE_BROWSER)) return process.env.CAPTURE_BROWSER
  const root = path.join(process.env.USERPROFILE || process.env.HOME || '', 'AppData', 'Local', 'ms-playwright')
  if (fs.existsSync(root)) {
    const dirs = fs.readdirSync(root).filter((name) => name.startsWith('chromium-')).sort((a, b) => {
      const na = Number(a.split('-')[1])
      const nb = Number(b.split('-')[1])
      return nb - na
    })
    for (const dir of dirs) {
      for (const sub of ['chrome-win64', 'chrome-win']) {
        const exe = path.join(root, dir, sub, 'chrome.exe')
        if (fs.existsSync(exe)) return exe
      }
    }
  }
  for (const candidate of [
    path.join(process.env['PROGRAMFILES'] || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env['PROGRAMFILES(X86)'] || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe')
  ]) if (fs.existsSync(candidate)) return candidate
  throw new Error('no chromium binary found; set CAPTURE_BROWSER')
}

const facts = {}
const shots = []
const pageErrors = []
const consoleErrors = []

async function main() {
  const server = await serve(DIST)
  const port = server.address().port
  const loopback = Object.values(os.networkInterfaces()).flat().find((item) => item && item.family === 'IPv4' && item.internal).address
  const base = 'http://' + loopback + ':' + port
  const browser = await chromium.launch({ executablePath: findBrowser(), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' })
  const page = await context.newPage()
  page.on('pageerror', (error) => pageErrors.push(String(error)))
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const style = document.createElement('style')
    style.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(style))
  })

  async function open(query) {
    await page.goto(base + '/' + (query ? '?' + query : ''), { waitUntil: 'networkidle' })
    await page.waitForSelector('[data-view]')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(250)
  }

  async function capture(name, query, options = {}) {
    await open(query)
    if (options.before) await options.before()
    await page.waitForTimeout(200)
    const file = path.join(OUT, name)
    await page.screenshot({ path: file, fullPage: true })
    shots.push(name)
    return file
  }

  // ---- AC1: 3F floor plan with the six-state legend ----
  await capture('01-3f-plan.png', 'floor=3F')
  facts.floor3 = await page.evaluate(() => {
    const legend = Array.from(document.querySelectorAll('[data-legend-status]'))
    return {
      legendCount: legend.length,
      legendLabels: legend.map((item) => item.querySelector('.legend__label').textContent),
      legendCounts: legend.map((item) => item.querySelector('.legend__count').textContent),
      blockCount: document.querySelectorAll('[data-room-id]').length,
      blockStatuses: Array.from(document.querySelectorAll('[data-room-id]')).map((block) => block.getAttribute('data-status')),
      statusCoverage: Array.from(new Set(Array.from(document.querySelectorAll('[data-room-id]')).map((block) => block.getAttribute('data-status')))).sort()
    }
  })
  facts.stats3 = await page.evaluate(() => {
    const value = (key) => document.querySelector(`[data-stat="${key}"] .stat-card__value`).textContent
    const hint = (key) => document.querySelector(`[data-stat="${key}"] .stat-card__hint`).textContent
    return { total: value('total'), vacant: value('vacant'), rate: value('rate'), expiring: value('expiring'), rateHint: hint('rate') }
  })

  await capture('02-5f-plan.png', 'floor=5F')
  facts.floor5 = await page.evaluate(() => ({
    blockCount: document.querySelectorAll('[data-room-id]').length,
    statusCoverage: Array.from(new Set(Array.from(document.querySelectorAll('[data-room-id]')).map((b) => b.getAttribute('data-status')))).sort(),
    total: document.querySelector('[data-stat="total"] .stat-card__value').textContent,
    rate: document.querySelector('[data-stat="rate"] .stat-card__value').textContent,
    vacant: document.querySelector('[data-stat="vacant"] .stat-card__value').textContent,
    expiring: document.querySelector('[data-stat="expiring"] .stat-card__value').textContent
  }))

  await capture('03-6f-plan.png', 'floor=6F')
  facts.floor6 = await page.evaluate(() => ({
    blockCount: document.querySelectorAll('[data-room-id]').length,
    statusCoverage: Array.from(new Set(Array.from(document.querySelectorAll('[data-room-id]')).map((b) => b.getAttribute('data-status')))).sort(),
    total: document.querySelector('[data-stat="total"] .stat-card__value').textContent,
    rate: document.querySelector('[data-stat="rate"] .stat-card__value').textContent,
    vacant: document.querySelector('[data-stat="vacant"] .stat-card__value').textContent,
    expiring: document.querySelector('[data-stat="expiring"] .stat-card__value').textContent
  }))

  // ---- list view ----
  await capture('04-list-view.png', 'floor=3F&view=list')
  facts.list = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tbody tr'))
    return {
      headers: Array.from(document.querySelectorAll('thead th')).map((th) => th.textContent),
      rows: rows.length,
      firstRow: rows.length ? rows[0].children.length + ' | ' + Array.from(rows[0].children).map((td) => td.textContent).join(' / ') : '(no rows)'
    }
  })

  // ---- AC3: filter applied, non-matching blocks stay but turn grey ----
  await capture('05-filter-dimmed.png', 'floor=3F&status=vacant')
  facts.filtered = await page.evaluate(() => {
    const blocks = Array.from(document.querySelectorAll('[data-room-id]'))
    const dimmed = blocks.filter((b) => b.getAttribute('data-dimmed') === 'true')
    const matched = blocks.filter((b) => b.getAttribute('data-dimmed') === 'false')
    const dimmedBlock = dimmed[0]
    const matchedBlock = matched[0]
    const styleOf = (el) => {
      if (!el) return null
      const style = getComputedStyle(el)
      return { background: style.backgroundColor, color: style.color, borderStyle: style.borderTopStyle }
    }
    return {
      total: blocks.length,
      dimmed: dimmed.length,
      matched: matched.length,
      matchedIds: matched.map((b) => b.getAttribute('data-room-id')),
      dimmedStyle: styleOf(dimmedBlock),
      matchedStyle: styleOf(matchedBlock),
      legendVisible: document.querySelectorAll('[data-legend-status]').length
    }
  })

  // ---- AC3b: filter matching nothing still keeps grey blocks ----
  await capture('06-filter-no-match.png', 'floor=3F&areaMin=400&areaMax=500')
  facts.noMatch = await page.evaluate(() => ({
    blocks: document.querySelectorAll('[data-room-id]').length,
    dimmed: document.querySelectorAll('[data-dimmed="true"]').length,
    banner: Array.from(document.querySelectorAll('.t-alert')).map((el) => el.textContent).join(' | ')
  }))

  // ---- AC4: plan load failure degrades to the list view ----
  await capture('07-plan-error-degrade.png', 'floor=3F&scene=plan-error')
  facts.planError = await page.evaluate(() => ({
    alertText: Array.from(document.querySelectorAll('.t-alert')).map((el) => el.textContent).join(' | '),
    planBlocks: document.querySelectorAll('[data-room-id]').length,
    tableRows: document.querySelectorAll('tbody tr').length,
    headers: Array.from(document.querySelectorAll('thead th')).map((th) => th.textContent),
    state: document.querySelector('.state-panel')?.getAttribute('data-state')
  }))

  // ---- remaining prototype states ----
  await capture('08-loading-skeleton.png', 'scene=loading')
  facts.loading = await page.evaluate(() => ({
    hint: document.querySelector('.plan-skeleton__hint')?.textContent,
    skeletonBlocks: document.querySelectorAll('.plan-skeleton__block').length
  }))

  await capture('09-empty-floor.png', 'scene=empty-floor')
  facts.emptyFloor = await page.evaluate(() => ({ text: document.querySelector('[data-state="empty-floor"]')?.textContent }))

  await capture('10-api-error.png', 'scene=api-error')
  facts.apiError = await page.evaluate(() => ({ text: document.querySelector('[data-state="api-error"]')?.textContent }))

  // ---- hover card ----
  await capture('11-hover-card.png', 'floor=3F', {
    before: async () => {
      const block = page.locator('[data-room-id="3F-301"]')
      await block.hover()
      await page.waitForSelector('[data-hover-room="3F-301"]')
    }
  })
  facts.hover = await page.evaluate(() => {
    const card = document.querySelector('[data-hover-room="3F-301"]')
    return { cardText: card?.textContent, visible: !!card }
  })

  // ---- room drawer ----
  await capture('12-room-drawer.png', 'floor=3F', {
    before: async () => {
      await page.locator('[data-room-id="3F-304"]').click()
      await page.waitForSelector('[data-drawer-room="3F-304"]')
    }
  })
  facts.drawer = await page.evaluate(() => ({ text: document.querySelector('[data-drawer-room="3F-304"]')?.textContent }))

  facts.consoleErrors = consoleErrors
  facts.pageErrors = pageErrors
  facts.shots = shots

  const lines = [
    'SHOTS=' + shots.length + ' ' + shots.join(','),
    'FLOOR3=' + JSON.stringify(facts.floor3),
    'STATS3=' + JSON.stringify(facts.stats3),
    'FLOOR5=' + JSON.stringify(facts.floor5),
    'FLOOR6=' + JSON.stringify(facts.floor6),
    'LIST=' + JSON.stringify(facts.list),
    'FILTERED=' + JSON.stringify(facts.filtered),
    'NO_MATCH=' + JSON.stringify(facts.noMatch),
    'PLAN_ERROR=' + JSON.stringify(facts.planError),
    'LOADING=' + JSON.stringify(facts.loading),
    'EMPTY_FLOOR=' + JSON.stringify(facts.emptyFloor),
    'API_ERROR=' + JSON.stringify(facts.apiError),
    'HOVER=' + JSON.stringify(facts.hover),
    'DRAWER=' + JSON.stringify(facts.drawer),
    'CONSOLE_ERRORS=' + consoleErrors.length + ' ' + JSON.stringify(consoleErrors),
    'PAGE_ERRORS=' + pageErrors.length + ' ' + JSON.stringify(pageErrors)
  ]
  fs.writeFileSync(LOG, lines.join('\n') + '\n', 'utf8')
  process.stdout.write(lines.join('\n') + '\n')

  await browser.close()
  server.close()
}

main().catch((error) => { process.stderr.write(String(error && error.stack || error) + '\n'); process.exitCode = 1 })