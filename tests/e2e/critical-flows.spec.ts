import { expect, test } from '@playwright/test';

test.describe('Critical Tracker Flows (Guest Mode)', () => {
  test('1. Guest marks a problem on /roadmap and progress persists across reload', async ({ page }) => {
    await page.goto('/roadmap');
    await expect(page.getByText('27-Step Java DSA & CP Roadmap')).toBeVisible();

    const toggleBtn = page.getByRole('button', {
      name: /Toggle status for Concatenation of Array/i,
    });
    await toggleBtn.click();
    await expect(page.getByText(/1 \/ 237/)).toBeVisible();

    await page.reload();
    await expect(page.getByText(/1 \/ 237/)).toBeVisible();
  });

  test('2. Spaced repetition D3 -> D7 flow via problem drawer and /revision', async ({ page }) => {
    await page.goto('/roadmap');
    // Open drawer for Two Sum / Concatenation of Array
    await page.getByText('Concatenation of Array').click();
    await page.getByRole('button', { name: 'Solved w/ hint' }).click();
    await page.getByRole('button', { name: 'Close problem drawer' }).click();

    await page.goto('/revision');
    // Enrolled at D3 (Upcoming tab because D3 is +3 days from today)
    await page.getByRole('button', { name: /Upcoming/i }).click();
    await expect(page.getByText('Concatenation of Array')).toBeVisible();
    await expect(page.getByText('D3', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Nailed it' }).first().click();
    await expect(page.getByText('D7', { exact: true })).toBeVisible();
  });

  test('3. Plan switcher and Checklist auto-derivation work cleanly', async ({ page }) => {
    await page.goto('/today');
    await expect(page.getByText("Today's Study Plan")).toBeVisible();
    await page.getByLabel('Study plan pace').selectOption('accelerated');
    await expect(page.getByText('Week 1 / 16')).toBeVisible();

    await page.goto('/checklist');
    await expect(page.getByText('Final Interview & CP Readiness Checklist')).toBeVisible();
  });
});
