import path from 'node:path'
import fs from 'node:fs'
import { chromium } from 'playwright'

const BASE_URL = (process.env.VERIFY_URL ?? 'http://127.0.0.1:5173').replace(/\/+$/, '')
const CAPTURE = process.env.CAPTURE_SCREENSHOTS === '1'
const DELIVERABLES_DIR = path.resolve(process.cwd(), 'deliverables')
const ARTIFACT_DIR = process.env.ARTIFACT_DIR ?? ''

function saveCopy(srcPath, filename) {
  if (ARTIFACT_DIR && fs.existsSync(ARTIFACT_DIR)) {
    fs.copyFileSync(srcPath, path.join(ARTIFACT_DIR, filename))
  }
}

async function main() {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
  })

  const failures = []
  const pageErrors = []
  const badHttp = []

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('response', (res) => {
      if (res.status() >= 400) {
        badHttp.push(`${res.status()} ${res.url()}`)
      }
    })

    await page.goto(`${BASE_URL}/?track=a`, { waitUntil: 'networkidle', timeout: 45000 })
    await page.waitForSelector('canvas', { timeout: 20000 })
    await page.waitForTimeout(800)

    if (CAPTURE) {
      const pNormal = path.join(DELIVERABLES_DIR, 'track-a-normal-overview.png')
      await page.screenshot({ path: pNormal })
      saveCopy(pNormal, 'track-a-normal-overview.png')
    }

    const trackANormalText = await page.locator('body').innerText()
    if (/\b5MWh\b/.test(trackANormalText) || trackANormalText.includes('5.015')) {
      failures.push('Track A still contains stale 5MWh or 5.015 string')
    }
    if (!trackANormalText.includes('12.50MWh 双舱液冷单元与泄爆顶盖特写')) {
      failures.push('Track A missing updated 12.50MWh closeup camera label')
    }

    await page.getByRole('button', { name: /THERMAL_RUNAWAY/i }).click()
    await page.waitForTimeout(1000)

    if (CAPTURE) {
      const pSop = path.join(DELIVERABLES_DIR, 'track-a-thermal-runaway-sop.png')
      await page.screenshot({ path: pSop })
      saveCopy(pSop, 'track-a-thermal-runaway-sop.png')
    }

    await page.getByRole('button', { name: /t\+0ms/i }).click()
    await page.waitForTimeout(500)
    const step0Check = await page.evaluate(() => {
      const text = document.body.innerText
      const powerMatch = text.match(/Total Power\s+([\d.]+)\s*MW/)
      const qf01ClosedInSld = text.includes('QF01 (Zone A)\nCLOSED')
      const fkStandbyInSld = text.includes('FK-5-1-12\nSTANDBY')
      return {
        totalMw: powerMatch ? Number(powerMatch[1]) : null,
        qf01ClosedInSld,
        fkStandbyInSld,
      }
    })
    console.log('[Verify Track A Replay t+0ms]', JSON.stringify(step0Check))
    if (step0Check.totalMw === null || Math.abs(step0Check.totalMw - 46.8) > 0.2) {
      failures.push(`Replay t+0ms expected Total Power ~46.80 MW, got ${step0Check.totalMw}`)
    }
    if (!step0Check.qf01ClosedInSld || !step0Check.fkStandbyInSld) {
      failures.push(`Replay t+0ms SLD mismatch: ${JSON.stringify(step0Check)}`)
    }

    await page.getByRole('button', { name: /t\+82ms/i }).click()
    await page.waitForTimeout(500)
    const step2Check = await page.evaluate(() => {
      const text = document.body.innerText
      const powerMatch = text.match(/Total Power\s+([\d.]+)\s*MW/)
      const qf01TrippedInSld = text.includes('QF01 (Zone A)\nTRIP 86L')
      const fkStandbyAt82ms = text.includes('FK-5-1-12\nSTANDBY')
      return {
        totalMw: powerMatch ? Number(powerMatch[1]) : null,
        qf01TrippedInSld,
        fkStandbyAt82ms,
      }
    })
    console.log('[Verify Track A Replay t+82ms]', JSON.stringify(step2Check))
    if (step2Check.totalMw === null || Math.abs(step2Check.totalMw - 23.4) > 0.2) {
      failures.push(`Replay t+82ms expected Total Power ~23.40 MW, got ${step2Check.totalMw}`)
    }
    if (!step2Check.qf01TrippedInSld || !step2Check.fkStandbyAt82ms) {
      failures.push(`Replay t+82ms SLD mismatch: ${JSON.stringify(step2Check)}`)
    }

    await page.getByRole('button', { name: /Simulate Field Purge/i }).click()
    await page.waitForTimeout(400)
    const holdoutBefore = await page.locator('body').innerText()
    if (!holdoutBefore.includes('30-MIN CONTINUOUS SAFETY HOLDOUT') || !holdoutBefore.includes('/ 30:00')) {
      failures.push('Track A 30-minute holdout banner missing after Field Purge')
    }

    if (CAPTURE) {
      const pReplay = path.join(DELIVERABLES_DIR, 'track-a-replay-and-holdout.png')
      await page.screenshot({ path: pReplay })
      saveCopy(pReplay, 'track-a-replay-and-holdout.png')
    }

    await page.getByRole('button', { name: /\+30min/i }).click()
    await page.waitForTimeout(300)
    const holdoutAfter = await page.locator('body').innerText()
    if (!holdoutAfter.includes('30:00 / 30:00') || !holdoutAfter.includes('RESET GATE UNLOCKED')) {
      failures.push('Track A fast-forward +30min did not unlock reset gate')
    }

    await page.goto(`${BASE_URL}/?track=b&lang=en`, { waitUntil: 'networkidle', timeout: 45000 })
    await page.waitForSelector('canvas', { timeout: 20000 })
    await page.waitForTimeout(900)

    if (CAPTURE) {
      const pShowroom = path.join(DELIVERABLES_DIR, 'track-b-showroom-en.png')
      await page.screenshot({ path: pShowroom })
      saveCopy(pShowroom, 'track-b-showroom-en.png')
    }

    const trackBText = await page.locator('body').innerText()
    if (/\b5MWh\b/.test(trackBText) || /\b8K\b/i.test(trackBText)) {
      failures.push('Track B still contains stale 5MWh or 8K text')
    }
    if (!trackBText.includes('12.50MWh Twin Liquid-Cooled Cabin Closeup')) {
      failures.push('Track B footer missing 12.50MWh Twin Liquid-Cooled Cabin Closeup')
    }

    await page.getByRole('button', { name: /12\.50MWh Twin Liquid-Cooled Cabin Closeup/i }).click()
    await page.waitForTimeout(1000)
    if (CAPTURE) {
      const pCloseup = path.join(DELIVERABLES_DIR, 'track-b-cabin-closeup-en.png')
      await page.screenshot({ path: pCloseup })
      saveCopy(pCloseup, 'track-b-cabin-closeup-en.png')
    }

    await page.getByRole('button', { name: /Compare: Live 3D/i }).click()
    await page.waitForTimeout(1400)
    if (CAPTURE) {
      const pSplit = path.join(DELIVERABLES_DIR, 'track-b-split-compare-en.png')
      await page.screenshot({ path: pSplit })
      saveCopy(pSplit, 'track-b-split-compare-en.png')
    }

    await page.getByRole('button', { name: /Exit Split Compare/i }).click()
    await page.waitForTimeout(300)
    await page.getByRole('button', { name: /Get Custom Quote/i }).click()
    await page.waitForTimeout(400)

    const companyInput = page.locator('input').first()
    await companyInput.fill('Hyperion Grid Storage')
    await page.waitForTimeout(300)

    const rfqCheck = await page.evaluate(() => {
      const mailLink = document.querySelector('[data-testid="rfq-email-link"]')
      const waLink = document.querySelector('[data-testid="rfq-whatsapp-link"]')
      const xLink =
        document.querySelector('[data-testid="rfq-x-link"]') ??
        document.querySelector('[data-testid="top-contact-x"]')
      const bodyText = document.body.innerText
      return {
        mailtoHref: mailLink?.getAttribute('href') ?? null,
        waHref: waLink?.getAttribute('href') ?? null,
        xHref: xLink?.getAttribute('href') ?? null,
        hasBrandPreview: bodyText.includes('Hyperion Grid Storage'),
      }
    })
    console.log('[Verify Track B Custom RFQ]', JSON.stringify({
      mailtoRouted: rfqCheck.mailtoHref?.startsWith('mailto:fiee973939@gmail.com?subject='),
      waRouted: rfqCheck.waHref?.startsWith('https://wa.me/16468015872?text='),
      xRouted: rfqCheck.xHref === 'https://x.com/ZzgTylor',
      hasBrandPreview: rfqCheck.hasBrandPreview,
    }))
    if (!rfqCheck.mailtoHref?.startsWith('mailto:fiee973939@gmail.com?subject=')) {
      failures.push(`Expected mailto:fiee973939@gmail.com?subject=, got ${rfqCheck.mailtoHref}`)
    }
    if (!rfqCheck.waHref?.startsWith('https://wa.me/16468015872?text=') || !rfqCheck.hasBrandPreview) {
      failures.push(`Track B RFQ missing routed wa.me/16468015872 link or live brand preview: ${rfqCheck.waHref}`)
    }
    if (rfqCheck.xHref !== 'https://x.com/ZzgTylor') {
      failures.push(`Expected X profile link https://x.com/ZzgTylor, got ${rfqCheck.xHref}`)
    }

    if (CAPTURE) {
      const pRfq = path.join(DELIVERABLES_DIR, 'track-b-custom-rfq-en.png')
      await page.screenshot({ path: pRfq })
      saveCopy(pRfq, 'track-b-custom-rfq-en.png')
    }

    await page.goto(`${BASE_URL}/?track=c`, { waitUntil: 'networkidle', timeout: 45000 })
    await page.waitForSelector('canvas', { timeout: 20000 })
    await page.waitForTimeout(700)
    const trackCText = await page.locator('body').innerText()
    console.log('[Verify Track C Capacity]', JSON.stringify({
      has1250MWh: trackCText.includes('12.50MWh'),
      has50MWhZones: trackCText.includes('50.00MWh North + 50.00MWh South'),
      hasStale5015: trackCText.includes('5.015'),
    }))
    if (!trackCText.includes('12.50MWh') || !trackCText.includes('50.00MWh North + 50.00MWh South')) {
      failures.push('Track C missing 12.50MWh or 50.00MWh North + 50.00MWh South')
    }
    if (trackCText.includes('5.015') || trackCText.includes('40.12')) {
      failures.push('Track C still displays stale 5.015 or 40.12')
    }

    if (CAPTURE) {
      const pC1 = path.join(DELIVERABLES_DIR, 'track-c-stage1-mcp-whitebox.png')
      await page.screenshot({ path: pC1 })
      saveCopy(pC1, 'track-c-stage1-mcp-whitebox.png')
    }
  } finally {
    await browser.close()
  }

  if (pageErrors.length > 0) {
    failures.push(`Page runtime errors: ${pageErrors.join('; ')}`)
  }
  if (badHttp.length > 0) {
    failures.push(`HTTP >= 400 responses: ${badHttp.join('; ')}`)
  }

  if (failures.length > 0) {
    console.error('UPGRADE VERIFICATION FAILED:')
    for (const f of failures) console.error(' -', f)
    process.exit(1)
  }

  console.log('ALL UPGRADE & REGRESSION CHECKS PASSED!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
