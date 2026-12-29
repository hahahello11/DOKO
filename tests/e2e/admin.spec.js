import { expect, settle, test } from './base.js'

// These change shared wording, so they run one after another.
test.describe.configure({ mode: 'serial' })

test('unsaved edits are not lost by switching tab, Cancel or Back', async ({ page, admin }) => {
  await admin('/overview')
  await page.goto('/admin')
  await page.getByRole('navigation', { name: 'Admin' }).getByRole('button', { name: 'Journeys' }).click()
  await page.getByRole('button', { name: 'Edit' }).first().click()
  const title = page.getByLabel('Title', { exact: true }).first()
  await title.fill('Half-finished title')
  let asked = 0
  page.on('dialog', (d) => {
    asked++
    d.dismiss()
  })
  await page.getByRole('button', { name: 'Testimonials' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.goBack()
  await expect(title).toHaveValue('Half-finished title')
  await expect(page).toHaveURL('/admin?tab=journeys')
  expect(asked).toBe(3)
})

test('the open tab survives a reload and is in view on a phone', async ({ page, admin }) => {
  await admin('/overview')
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/admin?tab=site')
  await expect(page.locator('h1')).toHaveText('Site content')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Site content')
  await expect(page.locator('nav [aria-current]')).toBeInViewport({ ratio: 0.9 })
})

test('wording changed in the admin shows on the site', async ({ page, admin }) => {
  await admin('/overview')
  await page.goto('/admin?tab=site')
  await page.getByText('Wording: buttons').click()
  await page.getByLabel('Start exploring').fill('Look around')
  await page.getByText('Choices: landscapes & activities').click()
  await page.getByRole('button', { name: 'Add landscape' }).click()
  await page.locator('fieldset', { hasText: 'landscapes' }).getByLabel('Name').last().fill('Volcanoes')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('All changes saved.')).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Look around' })).toBeVisible()
  await expect(page.locator('#planner').getByRole('button', { name: 'Volcanoes' })).toHaveCount(1)
})

test.describe('switch', () => {
  test.use({ skipIntro: false, contextOptions: { reducedMotion: 'no-preference' } })
  test('the loading screen can be switched off', async ({ page, admin }) => {
    const { site } = await admin('/site')
    await admin('/site', 'PUT', { ...site, brand: { ...site.brand, loader: false } })
    await page.goto('/about')
    await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0)
    await settle(page)
    await admin('/site', 'PUT', site)
  })
})

test('the order of the Journeys list is the order visitors see', async ({ page, admin }) => {
  await page.goto('/admin?tab=journeys')
  const names = async () => (await admin('/journeys')).items.filter((j) => j.published && j.onHome !== false).map((j) => j.place)
  const before = await names()
  const row = page.locator('main li').filter({ hasText: `${before[4]},` })
  await row.getByLabel('Position in the list').selectOption({ label: '1' })
  await expect.poll(async () => (await names())[0]).toBe(before[4])
  await page.goto('/')
  await expect(page.locator('#destinations h3')).toHaveText(before[4])
  await expect(page.locator('#itinerary option').first()).toContainText(before[4])
  await expect(page.locator('#itinerary select')).toHaveValue(/.+/)
  await expect(page.locator('#itinerary option:checked')).toContainText(before[4]) // it opens on the first one
  await expect(page.locator('#itinerary option').nth(1)).toContainText(before[0])
})

test('a big photo is made smaller before it is uploaded', async ({ page, admin }) => {
  await admin('/overview')
  await page.goto('/admin?tab=experiences')
  await page.getByRole('button', { name: 'Edit' }).first().click()
  const png = await page.evaluate(async () => {
    const c = Object.assign(document.createElement('canvas'), { width: 4000, height: 3000 })
    const g = c.getContext('2d')
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = `hsl(${i % 360} 60% 50%)`
      g.fillRect((i * 37) % 4000, (i * 91) % 3000, 90, 70)
    }
    const b = await new Promise((r) => c.toBlob(r, 'image/png'))
    return [...new Uint8Array(await b.arrayBuffer())]
  })
  await page.locator('input[type=file]').first().setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.from(png) })
  const field = page.getByPlaceholder('Unsplash photo ID or image URL')
  await expect(field).toHaveValue(/^\/uploads\/.+\.webp$/, { timeout: 20_000 })
  const size = await page.evaluate((src) => new Promise((r) => Object.assign(new Image(), { src, onload: (e) => r(e.target.naturalWidth) })), await field.inputValue())
  expect(size).toBe(2400)
})

test('visa answers, recent photos and WhatsApp are set in the admin', async ({ page, admin }) => {
  const { site: before } = await admin('/site')
  await page.goto('/admin?tab=site')
  await page.getByLabel('WhatsApp number').fill('+972 52 123 4567')
  await page.getByText('Home page: visa checker', { exact: true }).click()
  await page.getByLabel('Find a country').fill('italy')
  await page.getByText('Israel → Italy').click()
  await page.locator('li', { hasText: 'Israel → Italy' }).getByLabel('Usual time').fill('No waiting')
  await page.getByLabel(/^I have checked this/).check()
  await page.getByText('Home page: recent tours photos', { exact: true }).click()
  await page.getByLabel('Place', { exact: true }).first().fill('Eilat, Israel')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('All changes saved.')).toBeVisible()

  await page.goto('/')
  await expect(page.locator('#recent h3')).toHaveText('Eilat, Israel')
  const v = page.locator('#visa')
  await v.getByRole('button', { name: 'Italy' }).click()
  await expect(v.locator('h3')).toHaveText('No visa needed')
  await expect(v).toContainText('No waiting')
  await expect(v).toContainText('Checked ')

  // The visitor chooses WhatsApp and gets a message that is ready to send.
  await page.goto('/contact')
  await page.getByLabel('Full name').fill('Chat Person')
  await page.getByRole('textbox', { name: 'Email' }).fill(`chat${Date.now()}@example.com`)
  await page.getByLabel('Your message').fill('Is May too hot?')
  await page.getByRole('radio', { name: 'WhatsApp' }).check()
  await page.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(page.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/972521234567\?text=.*May%20too%20hot/)
  await page.goto('/admin?tab=enquiries')
  await expect(page.locator('li', { hasText: 'Chat Person' })).toContainText('WhatsApp')
  await admin('/site', 'PUT', before)
})

test('offices, contact persons and the Facebook link are set in the admin', async ({ page, admin }) => {
  const { site: before } = await admin('/site')
  await page.goto('/contact')
  const offices = page.locator('main li').filter({ has: page.locator('h3') })
  await expect(offices.locator('h3')).toHaveText(['Israel', 'New Zealand', 'Nepal'])
  await expect(offices.first()).toContainText('Main office')

  await page.goto('/admin?tab=site')
  await page.getByText('Page: Contact & offices', { exact: true }).click()
  const rows = page.locator('details[open] li').filter({ has: page.getByRole('radio', { name: 'Main office' }) })
  await rows.nth(2).getByLabel('Contact person').fill('Someone New')
  await page.getByRole('button', { name: 'Move office 3 up' }).click()
  await page.getByRole('button', { name: 'Add office' }).click()
  await expect(rows).toHaveCount(4)
  await rows.nth(3).getByLabel('Country', { exact: true }).fill('Portugal')
  await rows.nth(3).getByLabel('Town or city').fill('Porto')
  await rows.nth(3).getByRole('radio', { name: 'Main office' }).check()
  await page.getByLabel('Facebook page').fill('https://www.facebook.com/another.page')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('All changes saved.')).toBeVisible()

  await page.goto('/contact')
  await expect(offices.locator('h3')).toHaveText(['Israel', 'Nepal', 'New Zealand', 'Portugal'])
  await expect(offices.nth(1)).toContainText('Someone New')
  await expect(offices.nth(3)).toContainText('Main office')
  await expect(offices.first()).not.toContainText('Main office')
  await expect(page.getByRole('link', { name: 'Follow us on Facebook' })).toHaveCount(2)
  await expect(page.locator('footer').getByRole('link', { name: 'Follow us on Facebook' })).toHaveAttribute('href', 'https://www.facebook.com/another.page')
  await expect(page.locator('footer')).toContainText('Tel Aviv · Dhulabari · Auckland · Porto')
  await admin('/site', 'PUT', before)
})

test('an upcoming tour: added in the admin, shown on the home page, and named in the request', async ({ page, admin }) => {
  await admin('/overview')
  const day = new Date(Date.now() + 9 * 86400000)
  await page.goto('/admin?tab=upcoming')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByLabel('Title').fill('Snow day')
  await page.getByLabel('Date of the tour').fill(day.toISOString().slice(0, 10))
  await page.getByLabel('Price').fill('₪350 per person')
  await page.getByLabel('What’s included').fill('Bus from Tel Aviv\nLocal guide')
  await page.getByLabel('Photo', { exact: true }).fill('1610127685758-002974138232')
  await page.getByLabel('Describe the photo').fill('A snowy slope')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  const row = page.locator('main li').filter({ hasText: 'Snow day' })
  await expect(row).toContainText('₪350 per person')
  const { items } = await admin('/upcoming')
  const { id } = items.find((t) => t.title === 'Snow day')
  await admin('/upcoming/reorder', 'POST', { ids: [id, ...items.map((t) => t.id).filter((x) => x !== id)] })

  await page.goto('/')
  const section = page.locator('#upcoming')
  await expect(section.locator('h3').first()).toHaveText('Snow day')
  await expect(section).toContainText('₪350 per person')
  await expect(section.getByRole('listitem').filter({ hasText: 'Local guide' })).toHaveCount(1)
  // It comes straight after the opening film, before the visa checker.
  const order = await page.locator('main section[id]').evaluateAll((all) => all.map((x) => x.id))
  expect(order.indexOf('visa') - order.indexOf('upcoming')).toBe(1)
  expect(order.indexOf('upcoming')).toBeLessThanOrEqual(1)
  await section.getByRole('link', { name: 'Ask for a place' }).click()
  await expect(page.getByRole('heading', { name: 'Snow day' })).toBeInViewport()
  await expect(page.getByLabel('Your message')).toHaveValue(new RegExp(`Snow day on .*${day.getUTCDate()} `))

  await admin(`/upcoming/${id}`, 'DELETE')
})

test('the look of the website is one choice in the admin', async ({ page, admin }) => {
  const { site } = await admin('/site')
  const button = page.locator('#top').getByRole('button', { name: site.words.buttons.explore })
  const colours = async () => [await button.evaluate((b) => getComputedStyle(b).backgroundColor), await page.locator('#visa h2 em').evaluate((x) => getComputedStyle(x).color)]
  await page.goto('/')
  expect(await colours()).toEqual(['rgb(255, 223, 43)', 'rgb(194, 24, 91)'])
  await page.goto('/admin?tab=site')
  await page.getByRole('radio', { name: /^Raspberry/ }).check()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('All changes saved.')).toBeVisible()
  // The page already arrives in the new look, so nothing flashes.
  expect(await (await page.request.get('/')).text()).toContain('<html lang="en" data-look="raspberry">')
  await page.goto('/')
  expect((await colours())[0]).toBe('rgb(216, 27, 96)')
  await admin('/site', 'PUT', { ...site, brand: { ...site.brand, look: 'nonsense' } })
  expect((await admin('/site')).site.brand.look).toBe('lemon')
})
