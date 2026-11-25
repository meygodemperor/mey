import { expect, test } from "@playwright/test";
import { SIGIL_BOUNDS, TITLE_OVERLAP } from "../src/lib/vigil-layout";

/**
 * Multi-viewport rendering guarantees for The Vigil.
 *
 * The countdown screen solves a single scale S from the viewport and derives
 * every box from it, so the same assertions must hold at every size:
 * no overflow, correct sigil box aspect, exact title overlap into the sigil
 * box, and a non-overlapping vertical order below it.
 */

const VIEWPORTS = [
  { name: "1080p TV", w: 1920, h: 1080 },
  { name: "laptop", w: 1366, h: 768 },
  { name: "phone landscape", w: 800, h: 360 },
  { name: "phone portrait", w: 390, h: 844 },
  { name: "ultrawide TV", w: 3840, h: 1080 },
  { name: "4K TV", w: 2560, h: 1440 },
  { name: "small tablet", w: 1024, h: 768 },
  { name: "tiny window", w: 480, h: 320 },
];

const EPS = 6; // px slack (vigil-drift transform, subpixel rounding)

async function measure(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main")!;
    const stack = document.querySelector('[data-testid="vigil-stack"]')!;
    const sigil = document.querySelector('[data-testid="vigil-sigil"]')!;
    const title = document.querySelector('[data-testid="vigil-title"]')!;
    const countdown = document.querySelector('[data-testid="vigil-countdown"]')!;
    const tagline = document.querySelector('[data-testid="vigil-tagline"]')!;
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, bottom: r.bottom, top: r.top };
    };
    return {
      main: rect(main),
      stack: rect(stack),
      sigil: rect(sigil),
      title: rect(title),
      countdown: rect(countdown),
      tagline: rect(tagline),
      mainScrollW: (main as HTMLElement).scrollWidth,
      mainClientW: (main as HTMLElement).clientWidth,
      digitCount: countdown.querySelectorAll("[class*='tabular-nums']").length,
    };
  });
}

for (const vp of VIEWPORTS) {
  test(`vigil fits at ${vp.name} (${vp.w}x${vp.h})`, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.goto("/festival/countdown");
    await expect(page.getByTestId("vigil-stack")).toBeVisible();

    // Let the measure-and-correct pass converge: stack must settle inside main.
    await expect
      .poll(async () => {
        const m = await measure(page);
        return (
          m.stack.top >= m.main.top - EPS &&
          m.stack.bottom <= m.main.bottom + EPS
        );
      }, { timeout: 30_000 })
      .toBe(true);

    const m = await measure(page);

    // 1. Nothing overflows the screen, horizontally or vertically.
    expect(m.stack.bottom).toBeLessThanOrEqual(m.main.bottom + EPS);
    expect(m.stack.top).toBeGreaterThanOrEqual(m.main.top - EPS);
    expect(m.mainScrollW).toBeLessThanOrEqual(m.mainClientW + 1);

    // 2. The sigil box keeps the artwork's exact aspect ratio.
    expect(m.sigil.w / m.sigil.h).toBeCloseTo(SIGIL_BOUNDS.aspect, 2);

    // 3. The title overlaps the sigil box by exactly TITLE_OVERLAP of box height.
    const expectedTitleTop = m.sigil.y + m.sigil.h * (1 - TITLE_OVERLAP);
    expect(m.title.y).toBeCloseTo(expectedTitleTop, 0);

    // 4. Vertical order: title sits fully above countdown, countdown above tagline.
    expect(m.title.bottom).toBeLessThanOrEqual(m.countdown.top + EPS);
    expect(m.countdown.bottom).toBeLessThanOrEqual(m.tagline.top + EPS);

    // 5. The countdown actually rendered its four digit cells.
    expect(m.digitCount).toBe(4);

    // 6. Content is not degenerate (fonts solved to positive sizes).
    expect(m.title.h).toBeGreaterThan(vp.h * 0.04);
    expect(m.countdown.h).toBeGreaterThan(vp.h * 0.04);
    expect(m.sigil.w).toBeGreaterThan(120);
  });
}

test("vigil re-solves when the viewport resizes", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/festival/countdown");
  await expect(page.getByTestId("vigil-stack")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(async () => {
      const m = await measure(page);
      return m.stack.bottom <= m.main.bottom + EPS && m.stack.top >= m.main.top - EPS;
    }, { timeout: 30_000 })
    .toBe(true);

  const m = await measure(page);
  expect(m.sigil.w).toBeLessThan(390);
  expect(m.sigil.w / m.sigil.h).toBeCloseTo(SIGIL_BOUNDS.aspect, 2);
});
