import AxeBuilder from '@axe-core/playwright'
import { expect, PAGES, settle, test } from './base.js'

const SIZES = [[320, 640], [375, 812], [768, 1024], [1024, 768], [1440, 900]]

/** Text and controls past the edge. Photos are left out: their frames crop them on purpose. */
const offSide = () => {
  const w = document.documentElement.clientWidth
  const wide = document.documentElement.scrollWidth > w ? ['the page itself'] : []
  for (const el of document.querySelectorAll('main :is(h1,h2,p,button,input,select,textarea), footer :is(p,button,input,a)')) {
    const b = el.getBoundingClientRect()
    if (b.width > 1 && b.left > -100 && b.right > w + 1 && !el.closest('[aria-hidden]')) wide.push(`${el.tagName} ${el.textContent.slice(0, 30)}`)
  }
  return wide
}

// Each page is opened once and checked at every size.
for (const path of PAGES) {
  test(`${path} fits every screen and follows the accessibility rules`, async ({ page }) => {
    test.slow() // five sizes and two scans take a while on a busy computer
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(path)
    await settle(page)
    await page.waitForTimeout(900) // entrance movement finishes
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(150)
      expect(await page.evaluate(offSide), `off the side at ${width}px`).toEqual([])
      if (width !== 375 && width !== 1440) continue
      // Text over photos can't be measured by this tool, so contrast is checked by eye.
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).disableRules(['color-contrast']).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((x) => x.target).join(' | ')}`), `accessibility at ${width}px`).toEqual([])
    }
  })
}

test('the open menu keeps the keyboard, and Escape gives it back', async ({ page }) => {
  await page.goto('/about')
  await settle(page)
  const toggle = page.getByRole('button', { name: 'Open menu' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#menu')).toBeVisible()
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement.closest('#page'))).toBe(false)
  }
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(page.locator('#menu')).toHaveCount(0)
  expect(await page.evaluate(() => document.getElementById('page').inert)).toBe(false)
})

test('phone globe: only the chosen place is named, and a tap picks the nearest pin', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('[data-map]').scrollIntoViewIfNeeded()
  const names = page.locator('[data-map] text:visible')
  await expect(names).toHaveCount(1)
  const pin = page.locator('[data-pin][aria-label^="Ha Long"]')
  await expect(pin).toHaveCSS('opacity', '1') // the globe has turned
  const b = await pin.locator('.ring').boundingBox()
  expect(b.width).toBeGreaterThan(11)
  await page.mouse.click(b.x + b.width / 2 + 12, b.y + b.height / 2)
  await expect(names).toHaveText('Ha Long')
  const label = await names.boundingBox()
  expect(label.height).toBeGreaterThan(13)
  expect(label.x).toBeGreaterThanOrEqual(0)
  expect(label.x + label.width).toBeLessThanOrEqual(375)
})

test('laptop: the globe sits in the middle of its row and turns to each place', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('[data-map]').scrollIntoViewIfNeeded()
  const middle = async (l) => { const b = await l.boundingBox(); return b.y + b.height / 2 }
  const globe = page.locator('[data-map] svg')
  expect(Math.abs((await middle(globe)) - (await middle(page.locator('[data-map] + div'))))).toBeLessThan(8)
  // The far side: hidden at first, then brought to the middle by the arrows.
  const pin = page.locator('[data-pin][aria-label^="Patagonia"]')
  await expect(pin).toHaveCSS('opacity', '0')
  while ((await page.locator('#atlas h3').innerText()) !== 'The W & the Wind') {
    const before = await page.locator('#atlas h3').innerText()
    await page.locator('#atlas').getByRole('button', { name: /^Previous place/ }).click()
    await expect(page.locator('#atlas h3')).not.toHaveText(before)
  }
  await expect(pin).toHaveCSS('opacity', '1')
  const [g, p] = [await globe.boundingBox(), await pin.locator('.ring').boundingBox()]
  expect(Math.abs(p.x + p.width / 2 - (g.x + g.width / 2))).toBeLessThan(5)
})

test('a long tour name stays clear of the menu on the smallest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/tours/khumbu')
  await settle(page)
  const header = await page.locator('header nav').boundingBox()
  const back = await page.locator('[data-hero] a[href="/tours"]').boundingBox()
  expect(back.y).toBeGreaterThanOrEqual(header.y + header.height)
  const nav = await page.getByRole('navigation', { name: 'Other destinations' }).boundingBox()
  const hero = await page.locator('[data-hero]').boundingBox()
  expect(nav.y + nav.height).toBeLessThanOrEqual(hero.y + hero.height)
})

test('the full name stands beside the logo on every screen, clear of the menu', async ({ page }) => {
  await page.goto('/about')
  await settle(page)
  const name = page.locator('header').getByText('TOURS & TRAVEL')
  for (const width of [320, 375, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(name).toBeVisible()
    const right = await name.evaluate((el) => el.getBoundingClientRect().right)
    const next = await page.locator('header nav > *:visible').nth(1).evaluate((el) => el.getBoundingClientRect().left)
    expect(right + 8, `at ${width}px`).toBeLessThanOrEqual(next)
  }
  await expect(page.locator('footer').getByText('TOURS & TRAVEL', { exact: true })).toBeVisible()
})

test('the headline’s lines start at one left edge, in line with the text below', async ({ page }) => {
  for (const width of [375, 768, 1366]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await settle(page)
    const edges = await page.locator('[data-hero-title] > span > span, [data-hero-meta] p').evaluateAll((all) => all.slice(0, 4).map((x) => Math.round(x.getBoundingClientRect().left)))
    expect(edges, `at ${width}px`).toEqual(Array(4).fill(edges[3]))
  }
})

test('the traveller logo is in the header, the footer and the icons', async ({ page }) => {
  await page.goto('/about')
  await settle(page)
  for (const place of ['header', 'footer']) {
    const { width, height } = await page.locator(`${place} svg[viewBox="0 0 199 233"], ${place} svg[viewBox="0 0 197 229"]`).boundingBox()
    expect(height / width, place).toBeCloseTo(1.17, 1) // never squashed
  }
  for (const icon of await page.locator('link[rel=icon], link[rel=apple-touch-icon]').evaluateAll((all) => all.map((x) => x.href))) {
    const r = await page.request.get(icon)
    expect([r.status(), r.headers()['content-type'].split('/')[0]], icon).toEqual([200, 'image'])
  }
})
