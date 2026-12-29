import { chromium } from 'playwright'

const BASE_URL = process.env.REPRO_URL ?? 'http://127.0.0.1:5173'

function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

async function main() {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
  })

  const failures = []

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()

    await page.goto(`${BASE_URL}/?track=a`, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas', { timeout: 15000 })
    await page.getByRole('button', { name: /THERMAL_RUNAWAY/i }).click()
    await page.waitForTimeout(1400)

    const bug1And2 = await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      const canvasParent = canvas?.parentElement?.parentElement ?? canvas?.parentElement
      const canvasRect = canvas?.getBoundingClientRect()
      const overflowStyle = canvasParent ? getComputedStyle(canvasParent).overflow : 'visible'

      const bessPin = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('BESS-A2 ·')
      )
      const pinRect = bessPin?.getBoundingClientRect() ?? null

      const bodyText = document.body.innerText
      const totalMwMatch = bodyText.match(/Total Power\s+([\d.]+)\s*MW/)
      const pcsA2Match = bodyText.match(/PCS-TX-A2[\s\S]{0,40}?([\d.]+)\s*MW\s*·\s*AC\s*(ON|TRIP)/)

      return {
        overflowStyle,
        canvasTop: canvasRect ? Math.round(canvasRect.top) : null,
        pinHeightPx: pinRect ? Math.round(pinRect.height) : 0,
        pinTopPx: pinRect ? Math.round(pinRect.top) : null,
        totalActivePowerMw: totalMwMatch ? Number(totalMwMatch[1]) : null,
        pcsA2PowerMw: pcsA2Match ? Number(pcsA2Match[1]) : null,
        pcsA2AcState: pcsA2Match ? pcsA2Match[2] : null,
      }
    })

    console.log('[Repro 1 · 3D Html Pin Scale & Overflow]', JSON.stringify(bug1And2))
    if (bug1And2.pinHeightPx > 32) {
      failures.push(`Bug1: BESS-A2 3D pin bloated to ${bug1And2.pinHeightPx}px height (> 32px max)`)
    }
    if (bug1And2.overflowStyle !== 'hidden') {
      failures.push(`Bug1: 3D canvas container overflow is "${bug1And2.overflowStyle}" instead of "hidden"`)
    }
    if (bug1And2.pcsA2PowerMw !== 0 || bug1And2.pcsA2AcState !== 'TRIP') {
      failures.push(
        `Bug2: QF01 is isolated but PCS-TX-A2 still outputs ${bug1And2.pcsA2PowerMw} MW (AC ${bug1And2.pcsA2AcState}), Total Power = ${bug1And2.totalActivePowerMw} MW`
      )
    }

    await page.goto(`${BASE_URL}/?track=b&lang=en`, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas', { timeout: 15000 })
    await page.waitForTimeout(900)

    const bug3aAnd4 = await page.evaluate(() => {
      const topNav = document.querySelector('header')
      const topNavText = topNav?.innerText ?? ''
      const hasChineseInTopBar = /[\u4e00-\u9fff]/.test(topNavText)

      const dockVideo = document.querySelector('aside video')
      const dockVideoHasControls = dockVideo ? dockVideo.hasAttribute('controls') : false

      return {
        topNavText: topNavText.replace(/\s+/g, ' ').trim(),
        hasChineseInTopBar,
        dockVideoHasControls,
      }
    })

    console.log('[Repro 3a & 4 · Track B Video Controls & EN Top Bar]', JSON.stringify(bug3aAnd4))
    if (bug3aAnd4.dockVideoHasControls) {
      failures.push('Bug3a: Track B right-dock <video> has native controls overlapping bottom HUD title')
    }
    if (bug3aAnd4.hasChineseInTopBar) {
      failures.push(`Bug4: Track B ?lang=en top bar still contains Chinese: "${bug3aAnd4.topNavText}"`)
    }

    await page.getByRole('button', { name: /Compare: Live 3D/i }).click()
    await page.waitForTimeout(400)

    const bug3b = await page.evaluate(() => {
      const exitBtn = Array.from(document.querySelectorAll('button')).find((b) =>
        /Exit Split Compare/i.test(b.textContent ?? '')
      )
      const brandHeader = document.querySelector('[data-testid="track-b-showroom"] header')
      const climateBar = document.querySelector('[data-testid="track-b-showroom"] section')
      const liveBadge = Array.from(document.querySelectorAll('div')).find(
        (d) => d.children.length === 0 && /LIVE WEBGL 3D DIGITAL TWIN/i.test(d.textContent ?? '')
      )
      const headerRect = (exitBtn ?? brandHeader)?.getBoundingClientRect()
      const brandRect = brandHeader?.getBoundingClientRect()
      const climateRect = climateBar?.getBoundingClientRect()
      const badgeRect = liveBadge?.getBoundingClientRect()
      const lowestTopChrome = Math.max(brandRect?.bottom ?? 0, climateRect?.bottom ?? 0)

      return {
        brandBottom: brandRect ? Math.round(brandRect.bottom) : null,
        climateBottom: climateRect ? Math.round(climateRect.bottom) : null,
        exitBottom: headerRect ? Math.round(headerRect.bottom) : null,
        badgeTop: badgeRect ? Math.round(badgeRect.top) : null,
        overlapsHeader:
          badgeRect ? badgeRect.top < lowestTopChrome + 6 : true,
      }
    })

    console.log('[Repro 3b · Split Compare Badge Position]', JSON.stringify(bug3b))
    if (bug3b.overlapsHeader) {
      failures.push(
        `Bug3b: LIVE WEBGL 3D badge top (${bug3b.badgeTop}px) collides with header bottom (${bug3b.brandBottom}px)`
      )
    }

    await page.getByRole('button', { name: /Exit Split Compare/i }).click()
    await page.getByRole('button', { name: /03.*Cabin Closeup/i }).click()
    await page.waitForTimeout(1300)

    const bug1TrackB = await page.evaluate(() => {
      const brandCard = document.querySelector('[data-testid="track-b-showroom"] header > div')
      const pins = Array.from(document.querySelectorAll('canvas ~ div button, div button')).filter((b) =>
        /^(BESS|PCS|GIS|FIRE)-/.test((b.textContent ?? '').trim())
      )
      const maxPinHeight = pins.reduce((m, p) => Math.max(m, p.getBoundingClientRect().height), 0)
      const brandRect = brandCard?.getBoundingClientRect()
      let zBleed = false
      if (brandRect) {
        for (const p of pins) {
          const r = p.getBoundingClientRect()
          if (r.left < brandRect.right && r.right > brandRect.left && r.top < brandRect.bottom && r.bottom > brandRect.top) {
            const topEl = document.elementFromPoint(
              Math.max(brandRect.left + 10, Math.min(brandRect.right - 10, (r.left + r.right) / 2)),
              Math.max(brandRect.top + 10, Math.min(brandRect.bottom - 10, (r.top + r.bottom) / 2))
            )
            if (topEl && p.contains(topEl)) zBleed = true
          }
        }
      }
      return { maxPinHeight: Math.round(maxPinHeight), zBleed }
    })

    console.log('[Repro 1b · Track B Cabin Closeup Pin Scale]', JSON.stringify(bug1TrackB))
    if (bug1TrackB.maxPinHeight > 32 || bug1TrackB.zBleed) {
      failures.push(
        `Bug1b: Track B closeup max pin height=${bug1TrackB.maxPinHeight}px, zBleed=${bug1TrackB.zBleed}`
      )
    }
  } finally {
    await browser.close()
  }

  if (failures.length > 0) {
    console.error('REPRO FAILURES (' + failures.length + '):')
    for (const f of failures) console.error(' - ' + f)
    process.exit(1)
  }
  console.log('ALL 4 BUG CHECKS PASSED!')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
