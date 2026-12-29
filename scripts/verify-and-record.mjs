import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DELIVERABLES = path.join(ROOT, 'deliverables')
const FRAMES_C = path.join(ROOT, '.tmp-frames-c')
const FRAMES_B = path.join(ROOT, '.tmp-frames-b')

function startPreviewServer(port = 4173) {
  const proc = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Preview server startup timeout')), 15000)
    proc.stdout.on('data', (d) => {
      const txt = d.toString()
      if (txt.includes(String(port)) || txt.includes('Local:')) {
        clearTimeout(timer)
        resolve(proc)
      }
    })
    proc.on('error', (e) => {
      clearTimeout(timer)
      reject(e)
    })
  })
}

function encodeMp4(framesDir, fps, outMp4) {
  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-framerate',
      String(fps),
      '-i',
      path.join(framesDir, 'frame-%04d.jpg'),
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'fast',
      '-crf',
      '20',
      '-movflags',
      '+faststart',
      outMp4,
    ]
    const ff = spawn('ffmpeg', args, { stdio: 'inherit' })
    ff.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`ffmpeg exited with code ${code}`))
    })
  })
}

async function main() {
  fs.mkdirSync(DELIVERABLES, { recursive: true })
  fs.rmSync(FRAMES_C, { recursive: true, force: true })
  fs.rmSync(FRAMES_B, { recursive: true, force: true })
  fs.mkdirSync(FRAMES_C, { recursive: true })
  fs.mkdirSync(FRAMES_B, { recursive: true })

  const port = 4179
  const server = await startPreviewServer(port)
  const baseUrl = `http://127.0.0.1:${port}`

  let browser
  try {
    browser = await chromium.launch({
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      headless: true,
      args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
    })

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    })

    const page = await context.newPage()
    const consoleErrors = []
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    console.log('[Verify] Checking Track A (Engineering & SOP Twin)...')
    await page.goto(`${baseUrl}/?track=a`, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas', { timeout: 15000 })
    await page.waitForTimeout(1200)
    await page.screenshot({ path: path.join(DELIVERABLES, 'track-a-normal-overview.png') })

    const thermalBtn = page.getByText(/热失控|THERMAL_RUNAWAY|138\.6/i).first()
    if (await thermalBtn.isVisible().catch(() => false)) {
      await thermalBtn.click()
      await page.waitForTimeout(1200)
    }
    await page.screenshot({ path: path.join(DELIVERABLES, 'track-a-thermal-runaway-sop.png') })

    console.log('[Verify] Checking Track B (Presales Bilingual 3D Showroom)...')
    await page.goto(`${baseUrl}/?track=b&lang=en`, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas', { timeout: 15000 })
    await page.waitForTimeout(1200)
    await page.screenshot({ path: path.join(DELIVERABLES, 'track-b-showroom-en.png') })

    await page.getByRole('button', { name: /Compare: Live 3D/i }).click()
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(DELIVERABLES, 'track-b-split-compare-en.png') })
    await page.getByRole('button', { name: /Exit Split Compare/i }).click()
    await page.getByRole('button', { name: /03.*Cabin Closeup/i }).click()
    await page.waitForTimeout(1200)
    await page.screenshot({ path: path.join(DELIVERABLES, 'track-b-cabin-closeup-en.png') })

    await page.goto(`${baseUrl}/?track=b&kiosk=1&tour=1`, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas', { timeout: 15000 })
    await page.waitForTimeout(800)
    const fpsB = 10
    const totalFramesB = 150
    for (let i = 0; i < totalFramesB; i++) {
      const p = path.join(FRAMES_B, `frame-${String(i + 1).padStart(4, '0')}.jpg`)
      await page.screenshot({ path: p, type: 'jpeg', quality: 88 })
      await page.waitForTimeout(95)
    }
    const outVideoB = path.join(DELIVERABLES, 'track-b-presales-showroom-15s.mp4')
    await encodeMp4(FRAMES_B, fpsB, outVideoB)

    console.log('[Verify] Recording Track C 30-Second Viral Auto-Reel (1920x1080)...')
    await page.goto(`${baseUrl}/?track=c&kiosk=1`, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas', { timeout: 15000 })
    await page.waitForTimeout(800)

    const fpsC = 10
    const totalFramesC = 300
    for (let i = 0; i < totalFramesC; i++) {
      const sec = +(i / fpsC).toFixed(2)
      await page.evaluate((t) => {
        if (typeof window.__seekTrackCReel === 'function') {
          window.__seekTrackCReel(t)
        }
      }, sec)
      await page.waitForTimeout(35)
      const p = path.join(FRAMES_C, `frame-${String(i + 1).padStart(4, '0')}.jpg`)
      await page.screenshot({ path: p, type: 'jpeg', quality: 88 })
      if (i === 45) {
        await page.screenshot({ path: path.join(DELIVERABLES, 'track-c-stage1-mcp-whitebox.png') })
      } else if (i === 130) {
        await page.screenshot({ path: path.join(DELIVERABLES, 'track-c-stage2-studio-curtain.png') })
      } else if (i === 245) {
        await page.screenshot({ path: path.join(DELIVERABLES, 'track-c-stage3-fault-twin.png') })
      }
    }
    const outVideoC = path.join(DELIVERABLES, 'track-c-30s-viral-demo.mp4')
    await encodeMp4(FRAMES_C, fpsC, outVideoC)

    if (consoleErrors.length > 0) {
      console.warn('[Verify] Page errors observed:', consoleErrors)
      process.exitCode = 1
    } else {
      console.log('[Verify] Zero runtime page errors across all 3 tracks!')
    }
  } finally {
    if (browser) await browser.close()
    server.kill()
    fs.rmSync(FRAMES_C, { recursive: true, force: true })
    fs.rmSync(FRAMES_B, { recursive: true, force: true })
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
