import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'

export const test = base.extend<{ pageErrors: string[] }>({
  // Every test fails on an error of the page, even one that does not break what it checks.
  pageErrors: [
    async ({ page }, provide) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      await provide(errors)
      expect(errors, 'errors in the console of the page').toEqual([])
    },
    { auto: true },
  ],
})

/** The automatic rules of WCAG 2.2 AA (DOC-CAL-03, section 4.5). They do not replace a manual review. */
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const found = violations.map(
    (item) => `${item.id}: ${item.help} (${item.nodes.map((node) => node.target.join(' ')).join(', ')})`,
  )
  expect(found, 'accessibility violations').toEqual([])
}

/** The page must not need horizontal scrolling (WCAG 1.4.10). */
export async function expectNoSideScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, 'pixels wider than the screen').toBeLessThanOrEqual(0)
}

export { expect }
