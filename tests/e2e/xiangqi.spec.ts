import { expect, test, type Page } from '@playwright/test';

async function move(page: Page, from: string, to: string) {
  const board = page.getByRole('grid', { name: /Xiangqi|Cờ tướng/i });
  await board.locator(`[data-square="${from}"]`).click();
  await board.locator(`[data-square="${to}"]`).click();
}

test('plays Xiangqi locally from a direct URL and reviews and undoes moves', async ({ page }) => {
  await page.goto('/play/local?variant=xiangqi');
  const board = page.getByRole('grid', { name: /Xiangqi|Cờ tướng/i });
  await expect(board.getByRole('gridcell')).toHaveCount(90);
  await expect(board.locator('[data-square="b0"]')).toHaveAttribute('aria-label', /Horse Red|Mã Đỏ/);
  const from = (await board.locator('[data-square="b0"]').boundingBox())!;
  const to = (await board.locator('[data-square="c2"]').boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width * 0.2, to.y + to.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(board.locator('[data-square="c2"]')).toHaveAttribute('aria-label', /Horse Red|Mã Đỏ/);

  await page.getByRole('button', { name: /First position|Vị trí đầu ván/i }).click();
  await expect(board.locator('[data-square="b0"]')).toHaveAttribute('aria-label', /Horse Red|Mã Đỏ/);
  await page.getByRole('button', { name: /Live position|Vị trí hiện tại/i }).click();
  await page.getByRole('button', { name: /Undo move|Hoàn tác nước đi/i }).click();
  await expect(board.locator('[data-square="b0"]')).toHaveAttribute('aria-label', /Horse Red|Mã Đỏ/);

  await page.getByRole('button', { name: /International Chess|Cờ vua quốc tế/i }).click();
  const chess = page.getByRole('grid', { name: /International Chess|Cờ vua quốc tế/i });
  await expect(chess.getByRole('gridcell')).toHaveCount(64);
  await chess.locator('[data-square="e2"]').click();
  await chess.locator('[data-square="e4"]').click();
  await expect(chess.locator('[data-square="e4"]')).toHaveAttribute('aria-label', /Pawn White|Tốt Trắng/);
});

test('shares a Xiangqi invite with a second session and resumes the same game', async ({ page, browser }) => {
  await page.goto('/play/online?variant=xiangqi');
  const music = page.locator('audio[src="/sounds/quiet-board.mp3"]');
  await expect(music).toHaveCount(0);
  await expect(page.locator('#online-variant')).toHaveValue('XIANGQI');
  await page.getByRole('button', { name: /Create invite room|Tạo phòng mời đấu/i }).click();
  const invite = page.locator('#invite-link');
  await expect(invite).not.toHaveValue('');

  const context = await browser.newContext();
  try {
    const peer = await context.newPage();
    await peer.goto(await invite.inputValue());
    const peerBoard = peer.getByRole('grid', { name: /Xiangqi|Cờ tướng/i });
    await expect(peerBoard.getByRole('gridcell').first()).toHaveAttribute('data-square', 'i0');
    await expect(music).toHaveJSProperty('paused', true);
    await move(page, 'b0', 'c2');
    await expect.poll(() => music.evaluate((element) => (element as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
    await expect(peerBoard.locator('[data-square="c2"]')).toHaveAttribute('aria-label', /Horse Red|Mã Đỏ/);
    await move(peer, 'h9', 'g7');
    await expect(page.locator('[data-square="g7"]')).toHaveAttribute('aria-label', /Horse Black|Mã Đen/);

    await peer.reload();
    await expect(peerBoard.locator('[data-square="g7"]')).toHaveAttribute('aria-label', /Horse Black|Mã Đen/);
    await peer.getByRole('button', { name: /Review move 1, (Red|Đỏ)|Xem nước 1, (Red|Đỏ)/i }).click();
    await expect(peerBoard.locator('[data-square="h9"]')).toHaveAttribute('aria-label', /Horse Black|Mã Đen/);
    await peer.getByRole('button', { name: /Back to live board|Về bàn cờ hiện tại/i }).click();
    await expect(peerBoard.locator('[data-square="g7"]')).toHaveAttribute('aria-label', /Horse Black|Mã Đen/);
  } finally {
    await context.close();
  }
});

test('shows the Xiangqi check banner until the general is safe', async ({ page }) => {
  await page.goto('/play/local?variant=xiangqi');
  const banner = page.getByText(/^(Chiếu tướng!|Check!)$/);
  await expect(banner).toHaveCount(0);

  await move(page, 'b2', 'e2');
  await move(page, 'e6', 'e5');
  await move(page, 'e3', 'e4');
  await move(page, 'a6', 'a5');
  await move(page, 'e4', 'e5');
  await expect(banner).toBeVisible();

  await move(page, 'd9', 'e8');
  await expect(banner).toHaveCount(0);
});
