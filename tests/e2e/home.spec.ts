import { expect, test } from '@playwright/test';

test.describe('Phase 1 Foundation Smoke Tests', () => {
  test('renders Home page in light mode by default and toggles theme & language', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Switch language VI -> EN
    const langToggle = page.getByRole('button', { name: /English|Tiếng Việt/i });
    await langToggle.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Switch light -> dark mode
    const themeToggle = page.getByRole('button', { name: /theme|giao diện/i });
    await themeToggle.click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Switch active variant to Xiangqi
    const xiangqiButton = page.getByRole('button', { name: /Chinese Chess|Xiangqi/i });
    await xiangqiButton.click();
    await expect(xiangqiButton).toHaveAttribute('aria-pressed', 'true');
  });

  test('exposes healthy liveness endpoint', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
  });
});
