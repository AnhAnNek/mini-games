import { expect, test } from '@playwright/test';

test('starts background music on board interaction and remembers the mute setting', async ({ page }) => {
  await page.goto('/play/local?variant=xiangqi');
  const board = page.getByRole('grid', { name: /Xiangqi|Cờ tướng/i });
  const track = page.locator('audio[src="/sounds/quiet-board.mp3"]');
  const music = page.getByRole('button', { name: /^(Background music|Nhạc nền)$/i });

  await expect(music).toHaveAttribute('aria-pressed', 'true');
  await expect(track).toHaveJSProperty('paused', true);
  await board.locator('[data-square="b0"]').click();
  await board.locator('[data-square="c2"]').click();
  await expect.poll(() => track.evaluate((element) => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await expect(track).toHaveJSProperty('loop', true);

  await page.getByRole('button', { name: /First position|Vị trí đầu ván/i }).click();
  await expect(track).toHaveJSProperty('paused', true);
  await page.getByRole('button', { name: /Live position|Vị trí hiện tại/i }).click();
  await expect(track).toHaveJSProperty('paused', false);

  await music.click();
  await expect(track).toHaveJSProperty('paused', true);
  await page.reload();
  await expect(music).toHaveAttribute('aria-pressed', 'false');
  await board.locator('[data-square="b0"]').click();
  await expect(track).toHaveJSProperty('paused', true);
  await music.click();
  await expect.poll(() => track.evaluate((element) => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
});
