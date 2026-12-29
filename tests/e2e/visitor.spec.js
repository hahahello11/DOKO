import { expect, settle, signInAdmin, test } from './base.js'

test('a departure goes from the tour page into the planner, the admin and My trips', async ({ page }) => {
  await page.request.post('/api/auth/signup', { data: { name: 'Dep Tester', email: `dep${Date.now()}@example.com`, password: 'abcdefghij1' } })
  await page.goto('/tours/khumbu')
  const row = page.locator('label:has(input[name=departure])').filter({ hasNotText: 'Sold out' }).last()
  const date = await row.locator('span.font-semibold').first().innerText()
  const price = await row.locator('> span').last().innerText()
  await row.click()
  await page.getByRole('button', { name: 'Plan this journey' }).click()
  const planner = page.locator('#planner')
  await expect(planner.locator('fieldset')).toContainText(date)
  await expect(planner.locator('aside')).toContainText(date)
  await expect(planner.locator('aside')).toContainText(price)
  await planner.getByRole('button', { name: 'Continue' }).click()
  await expect(planner.getByRole('button', { name: 'More travellers' })).toBeVisible()
  await planner.getByRole('button', { name: 'Continue' }).click()
  await expect(planner.getByLabel('Full name')).toHaveValue('Dep Tester')
  await expect(planner.getByRole('status')).toHaveCount(0) // not sent until the visitor sends it
  await planner.getByRole('button', { name: 'Request my itinerary' }).click()
  await expect(planner.getByRole('status')).toContainText(date)
  const ref = (await planner.getByRole('status').innerText()).match(/DK-\w+/)[0]

  await page.goto('/account')
  await expect(page.locator('li', { hasText: ref })).toContainText(date)
  const admin = await signInAdmin(page)
  const saved = (await admin('/requests')).items.find((r) => r.ref === ref)
  expect(`$${saved.perPerson.toLocaleString('en-US')}`).toBe(price)
})

test('a tour longer than 21 days can be planned at its own length', async ({ page, admin }) => {
  const first = (await admin('/journeys')).items.find((j) => j.slug === 'khumbu')
  const slug = `long-${Date.now()}`
  await admin('/journeys', 'POST', { ...first, slug, title: 'The Long Way', days: 24, price: 9000, departures: [] })
  await page.goto(`/tours/${slug}`)
  await page.getByRole('button', { name: 'Plan this journey' }).click()
  await expect(page.locator('#days')).toHaveValue('24')
  await expect(page.locator('#planner aside')).toContainText('$9,000')
})

test('a problem found by the server opens the step where it can be fixed', async ({ page }) => {
  await page.route('**/api/plan', (r) => r.fulfill({ status: 400, json: { ok: false, message: 'Please check the highlighted fields.', errors: { days: 'Length must be 5 to 21 days.' } } }))
  await page.goto('/tours/lofoten')
  await page.getByRole('button', { name: 'Plan this journey' }).click()
  const p = page.locator('#planner')
  await p.getByRole('button', { name: 'Choose another time instead' }).click()
  await p.getByRole('button', { name: 'Continue' }).click()
  await expect(p.getByRole('button', { name: 'More travellers' })).toBeVisible()
  await p.getByRole('button', { name: 'Continue' }).click()
  await p.getByLabel('Full name').fill('A')
  await p.getByRole('textbox', { name: 'Email' }).fill('a@example.com')
  await p.getByRole('button', { name: 'Request my itinerary' }).click()
  await expect(p.locator('#days-err')).toHaveText('Length must be 5 to 21 days.')
})

test('every tour has its own address, title and description', async ({ page, request }) => {
  const html = await (await request.get('/tours/khumbu')).text()
  expect(html).toMatch(/<title>In the Shadow of Ama Dablam, Himalaya \| DOKO/)
  expect(html).toContain('/tours/khumbu" />')
  await page.goto('/tours')
  await page.locator('a[href="/tours/iceland"]').first().click()
  await expect(page).toHaveURL('/tours/iceland')
  await expect(page).toHaveTitle(/Iceland \| DOKO/)
  await page.goBack()
  await expect(page).toHaveURL('/tours')
  await expect(page.locator('h1')).toContainText('Every journey')
})

test('links from before still open, renamed tours redirect, wrong ones say so', async ({ page, request, admin }) => {
  await page.goto('/#/journey/khumbu')
  await expect(page).toHaveURL('/tours/khumbu')
  await page.goto('/#/tours?country=Nepal')
  await expect(page).toHaveURL('/tours?country=Nepal')

  const j = (await admin('/journeys')).items.find((x) => x.slug === 'bali')
  await admin(`/journeys/${j.id}`, 'PUT', { ...j, slug: 'bali-island' })
  const r = await request.get('/tours/bali', { maxRedirects: 0 })
  expect(r.status()).toBe(301)
  expect(r.headers().location).toBe('/tours/bali-island')

  expect((await page.goto('/tours/nowhere')).status()).toBe(404)
  await expect(page.locator('h1')).toHaveText('This path has grown over.')
})

test('with the server down, no demo content or prices are shown', async ({ page }) => {
  await page.route('**/api/content', (r) => r.abort())
  await page.route('**/', async (r) => {
    const x = await r.fetch()
    await r.fulfill({ response: x, body: (await x.text()).replace(/<script type="application\/json" id="content">.*?<\/script>/s, '') })
  })
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('We can’t reach the site.')
  await expect(page.locator('body')).not.toContainText('$')
  await page.unroute('**/api/content')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('h1')).toContainText('Go where')
})

test('a destination can be picked from the list, and matches are recommended', async ({ page, admin }) => {
  await page.goto('/')
  const p = page.locator('#planner')
  const rows = p.locator('fieldset li button')
  await expect(rows).toHaveCount(5)
  await expect(p.getByText('Recommended')).toHaveCount(0)
  await p.getByRole('button', { name: 'Deserts' }).click()
  await expect(p.getByText('Recommended')).not.toHaveCount(0)
  await expect(rows.first()).toContainText('Recommended')
  await p.getByRole('button', { name: /^Show all \d+ destinations/ }).click()
  await rows.filter({ hasText: 'Lofoten' }).click()
  await p.getByRole('button', { name: 'Show fewer' }).click()
  await expect(rows.filter({ hasText: 'Lofoten' })).toHaveAttribute('aria-pressed', 'true') // stays in sight
  await expect(p.locator('aside')).toContainText('Your journey')
  await expect(p.locator('aside')).toContainText('Lofoten')
  // A destination is enough: no landscape needed.
  await p.getByRole('button', { name: 'Deserts' }).click()
  await p.getByRole('button', { name: 'Continue' }).click()
  await p.getByRole('button', { name: 'May', exact: true }).click()
  await p.getByRole('button', { name: 'Continue' }).click()
  await p.getByRole('button', { name: 'More travellers' }).waitFor()
  await p.getByRole('button', { name: 'Continue' }).click()
  await p.getByLabel('Full name').fill('List Picker')
  await p.getByRole('textbox', { name: 'Email' }).fill(`list${Date.now()}@example.com`)
  await p.getByRole('button', { name: 'Request my itinerary' }).click()
  await expect(p.getByRole('status')).toContainText('DK-')
  expect((await admin('/requests')).items.find((r) => r.name === 'List Picker').slug).toBe('lofoten')
})

test('a visitor’s story waits for the admin, then appears', async ({ page, admin }) => {
  const quote = `We walked slowly and it was perfect ${Date.now()}.`
  await page.goto('/')
  await page.getByRole('button', { name: 'Share your story' }).click()
  const d = page.getByRole('dialog')
  await d.getByRole('button', { name: 'Send my story' }).click()
  await expect(d.getByLabel('Your story')).toBeFocused()
  await d.getByLabel('Your story').fill(quote)
  await d.getByLabel('Your trip').fill('Lofoten, June')
  await d.getByLabel('Full name').fill('Story Teller')
  await d.getByLabel('Email').fill('teller@example.com')
  await d.getByRole('button', { name: 'Send my story' }).click()
  await expect(d.getByRole('status')).toContainText('Thank you')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Share your story' })).toBeFocused()
  expect(await (await page.request.get('/api/content')).text()).not.toContain(quote)

  // The admin is told on every page, and approvals have a list of their own.
  const menu = page.getByRole('navigation', { name: 'Admin' })
  const row = page.locator('li', { hasText: quote })
  await page.goto('/admin?tab=testimonials')
  await expect(page.getByRole('status')).toContainText('waiting for your approval')
  await expect(page.getByRole('button', { name: 'Add' })).toBeVisible()
  await expect(row).toHaveCount(0)
  await expect(menu.getByRole('button', { name: /To approve/ })).toContainText('1')
  await page.getByRole('button', { name: 'Review' }).click()
  await row.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByText('Nothing is waiting.')).toBeVisible()
  await menu.getByRole('button', { name: 'Testimonials' }).click()
  await expect(row.getByRole('checkbox', { name: 'Live' })).toBeChecked()
  const live = await (await page.request.get('/api/content')).text()
  expect(live).toContain(quote)
  expect(live).not.toContain('teller@example.com')
  await page.goto('/')
  await page.locator('#voices').getByRole('button', { name: 'Previous story' }).click()
  await expect(page.locator('#voices blockquote')).toContainText('it was perfect')
  await admin(`/testimonials/${(await admin('/testimonials')).items.find((t) => t.quote === quote).id}`, 'DELETE')
})

test.describe('stories in motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
  test('stories move on by themselves, and wait while one is held', async ({ page }) => {
    await page.goto('/')
    await settle(page)
    const story = page.locator('#voices figure')
    await story.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(800)
    const b = await story.boundingBox()
    await page.mouse.move(b.x + 60, b.y + 60)
    await page.mouse.down()
    const first = await story.innerText()
    await page.waitForTimeout(6500)
    expect(await story.innerText()).toBe(first)
    await page.mouse.up()
    await expect(story).not.toHaveText(first, { timeout: 8000 })
  })
})

test('newsletter sign-ups reach the admin', async ({ page, admin }) => {
  await page.goto('/faq')
  await page.getByLabel('Field notes, once a month').fill('reader@example.com')
  await page.getByRole('button', { name: 'Subscribe' }).click()
  await expect(page.locator('footer').getByRole('status')).toBeVisible()
  expect((await admin('/subscribers')).items.some((x) => x.email === 'reader@example.com')).toBe(true)
})

test('photos far down the home page wait until they are needed', async ({ page }) => {
  let photos = 0
  page.on('request', (r) => r.url().includes('images.unsplash.com') && photos++)
  await page.goto('/')
  await settle(page)
  await page.waitForTimeout(1500)
  expect(photos).toBeLessThan(12)
})

test.describe('loading screen', () => {
  test.use({ skipIntro: false, contextOptions: { reducedMotion: 'no-preference' } })
  test('shows once per visit', async ({ page }) => {
    await page.goto('/about')
    const intro = page.getByRole('status', { name: /^Loading/ })
    await expect(intro).toBeVisible()
    expect((await intro.innerText()).replace(/\s+/g, ' ').trim()).toBe('DOKO TOURS') // nothing else
    // The screen between pages says the same.
    expect(await page.locator('#page [aria-hidden=true].fixed').allTextContents()).toEqual(['DOKO TOURS'])
    await expect(intro).toBeHidden({ timeout: 8000 })
    await page.goto('/faq')
    await settle(page)
    await expect(intro).toHaveCount(0)
  })
})

test('the first photo and the page code are asked for at once, in the size the page shows', async ({ page }) => {
  const photos = []
  page.on('request', (r) => r.resourceType() === 'image' && photos.push(r.url()))
  await page.setViewportSize({ width: 375, height: 812 })
  const html = await (await page.goto('/')).text()
  expect(html).toMatch(/rel="modulepreload" href="\/assets\/Home-/)
  const early = html.match(/media="\(max-width: 767px\)" href="([^"]+)"/)[1].replaceAll('&amp;', '&')
  await settle(page)
  // Any other address would be a second download. Repeats of the same one are not counted:
  // the stand-in photos switch the browser's cache off, so they say nothing about real visits.
  await expect(page.locator('main video').first()).toHaveAttribute('poster', early)
  const samePhoto = photos.filter((u) => u.split('?')[0] === early.split('?')[0])
  expect([...new Set(samePhoto)]).toEqual([early])
})

// The second size is a common phone with the browser's own bars showing.
for (const [width, height] of [[320, 568], [375, 640]])
  test(`after a request is sent, the whole message is on screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/tours/khumbu')
    await page.getByRole('button', { name: 'Plan this journey' }).click()
    const planner = page.locator('#planner')
    await planner.getByRole('button', { name: 'Choose another time instead' }).click()
    await planner.getByRole('button', { name: 'Continue' }).click()
    await planner.getByRole('button', { name: 'More travellers' }).waitFor()
    await planner.getByRole('button', { name: 'Continue' }).click()
    await planner.getByLabel('Full name').fill('Small Phone')
    await planner.getByRole('textbox', { name: 'Email' }).fill(`small${Date.now()}@example.com`)
    await planner.getByRole('button', { name: 'Request my itinerary' }).click()
    await planner.getByText(/DK-\w+/).waitFor()
    await page.waitForTimeout(1500) // scrolling finishes
    const { top, bottom, header } = await page.evaluate(() => ({
      top: document.querySelector('#planner [role=status] .eyebrow').getBoundingClientRect().top,
      bottom: [...document.querySelectorAll('#planner [role=status] p')].at(-1).getBoundingClientRect().bottom,
      header: document.querySelector('header').getBoundingClientRect().bottom,
    }))
    expect(top).toBeGreaterThanOrEqual(header)
    expect(bottom).toBeLessThanOrEqual(height)
  })

test('the visa checker follows the visitor to the form', async ({ page, admin }) => {
  await page.goto('/')
  const v = page.locator('#visa')
  const passport = v.getByRole('combobox', { name: 'Which passport do you have?' })
  const to = v.getByRole('combobox', { name: 'Where are you going?' })
  await expect(passport).toHaveValue('Israel')
  // Someone coming to Israel: the destination follows the passport.
  await passport.click()
  await passport.fill('fran')
  await v.getByRole('option', { name: 'France' }).click()
  await expect(to).toHaveValue('Israel')
  await passport.click()
  await v.getByRole('option', { name: 'Israel' }).click()
  await v.getByRole('button', { name: 'Greece', exact: true }).click()
  await expect(to).toHaveValue('Greece')
  await expect(v.locator('h3')).toHaveText('Let us check this one.') // nothing is claimed before the admin confirms it
  await expect(v.getByLabel('What is the trip for?').locator('option')).toHaveText(['Holiday', 'Visiting family', 'Business'])
  await v.getByLabel('What is the trip for?').selectOption('business')
  await v.getByRole('link', { name: 'Ask us to handle it' }).click()
  await expect(page).toHaveURL(/\/visa\?/)
  const form = page.locator('#ask')
  await expect(form.getByLabel('Passport country')).toHaveValue('Israel')
  await expect(form).toBeInViewport()
  await expect(form.getByLabel('Travelling to')).toHaveValue('Greece')
  await expect(form.getByLabel('Reason for travel')).toHaveValue('business')
  await form.getByLabel('Full name').fill('Visa Asker')
  await form.getByRole('textbox', { name: 'Email' }).fill(`visa${Date.now()}@example.com`)
  await form.getByRole('button', { name: 'Send enquiry' }).click()
  await expect(form.getByRole('status')).toContainText('EQ-')
  const saved = (await admin('/enquiries')).items.find((x) => x.name === 'Visa Asker')
  expect(saved.answers).toContainEqual(['Reason for travel', 'Business'])
})

test('countries: ten at a time from A to Z, found by typing, or written in', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/visa')
  const to = page.getByRole('combobox', { name: 'Where are you going?' })
  const list = page.getByRole('listbox')
  await to.click()
  await expect(list.getByRole('option').first()).toBeInViewport()
  await expect(list.getByRole('option').nth(9)).toBeInViewport({ ratio: 0.9 })
  const names = await list.getByRole('option').allTextContents()
  expect(names.length).toBeGreaterThan(190)
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')))
  expect(names).not.toContain('Israel') // the passport's own country
  expect(await list.evaluate((el) => Math.round(el.clientHeight / el.firstElementChild.offsetHeight))).toBe(10)
  // Short names find the country, with the keyboard alone.
  await to.fill('uk')
  await expect(list).toContainText('United Kingdom')
  await page.keyboard.press('ArrowDown')
  await to.fill('usa')
  await page.keyboard.press('Enter')
  await expect(to).toHaveValue('United States')
  await expect(list).toHaveCount(0)
  // Something that isn't in the list.
  await to.click()
  await page.getByRole('button', { name: 'Another country: write it yourself' }).click()
  await expect(to).toHaveValue('')
  await to.fill('Greenland')
  await page.getByRole('option', { name: 'Use “Greenland”' }).click()
  await expect(to).toHaveValue('Greenland')
  await expect(page.locator('#ask').getByLabel('Travelling to')).toHaveValue('Greenland')
  // Left empty, or left with Escape, it goes back.
  await to.click()
  await to.fill('')
  await page.keyboard.press('Escape')
  await expect(to).toHaveValue('Greenland')
  const passport = page.getByRole('combobox', { name: 'Which passport do you have?' })
  await passport.click()
  await passport.fill('Atlantis')
  await page.keyboard.press('Tab')
  await expect(passport).toHaveValue('Atlantis')
  await expect(to).toHaveValue('Greenland') // the visitor's own choice stays
})

test('tour pages lead to the next and the previous destination, in the admin’s order', async ({ page }) => {
  const { journeys } = await (await page.request.get('/api/content')).json()
  const at = journeys.findIndex((j) => j.slug === 'iceland')
  await page.goto('/tours/iceland')
  const nav = page.getByRole('navigation', { name: 'Other destinations' })
  await nav.getByRole('link', { name: /^Next destination/ }).click()
  await expect(page).toHaveURL(`/tours/${journeys[at + 1].slug}`)
  await expect(page.locator('h1')).toContainText(journeys[at + 1].title.split(' ')[0])
  await nav.getByRole('link', { name: /^Previous destination/ }).click()
  await expect(page).toHaveURL('/tours/iceland')
  await page.goto(`/tours/${journeys[0].slug}`)
  await expect(nav.getByRole('link', { name: /^Previous destination/ })).toHaveAttribute('href', `/tours/${journeys.at(-1).slug}`) // round to the end
})

test('the globe has a pin for every live tour', async ({ page }) => {
  await page.goto('/')
  const { journeys } = await (await page.request.get('/api/content')).json()
  await expect(page.locator('[data-pin]')).toHaveCount(journeys.length)
  await expect(page.locator('[data-pin][aria-label^="Chitwan"]')).toHaveCount(1) // left out of the places slider
})

test.describe('recent tours in motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
  test('on a slow connection the slideshow waits for its photo', async ({ page }) => {
    const slow = []
    await page.route(/1544735716/, (r) => slow.push(r)) // the first photo, held back
    await page.goto('/')
    await settle(page)
    await page.locator('#recent h3').scrollIntoViewIfNeeded()
    await expect.poll(() => slow.length).toBeGreaterThan(0)
    await page.waitForTimeout(6500)
    await expect(page.locator('#recent h3')).toHaveText('Khumbu, Nepal')
    for (const r of slow) await r.abort()
    await expect(page.locator('#recent h3')).not.toHaveText('Khumbu, Nepal', { timeout: 9000 })
  })
  test('the photo changes by itself, and waits while it is held', async ({ page }) => {
    await page.goto('/')
    await settle(page)
    const photo = page.locator('#recent [role=group] > div').first()
    const place = page.locator('#recent h3')
    await photo.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(800)
    const b = await photo.boundingBox()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await page.mouse.down()
    const first = await place.innerText()
    await page.waitForTimeout(6000)
    expect(await place.innerText()).toBe(first)
    await page.mouse.up()
    await expect(place).not.toHaveText(first, { timeout: 8000 })
  })
})

test('tours without a dollar price show our own words, and the planner keeps their length', async ({ page }) => {
  await page.goto('/tours/mount-hermon')
  await settle(page)
  await expect(page.locator('[data-hero]')).toContainText('350 NIS per person')
  await expect(page.locator('[data-hero]')).toContainText('1 day')
  await page.goto('/tours/south-korea')
  await settle(page)
  await expect(page.locator('[data-hero]')).toContainText('Ask us for the price')
  await expect(page.getByText('Stop 1', { exact: true })).toBeVisible()
  await page.goto('/')
  const summary = page.getByRole('complementary', { name: 'Your journey summary' })
  await page.locator('#planner').getByRole('button', { name: /^Mount Hermon/ }).click()
  await expect(summary).toContainText('1 day')
  await expect(summary).toContainText('350 NIS per person')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByLabel('Length of journey').fill('4') // another length has no agreed price
  await expect(summary).toContainText('4 days')
  await expect(summary).toContainText('Ask us for the price')
  expect(await page.locator('main').innerText()).not.toMatch(/NaN|undefined|\$0\b/)
})
