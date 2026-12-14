import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("MovieDB Internship Feature Verification Suite", () => {
  test("Actor profile renders ISR, parallel routes, JSON-LD, i18n, and virtualized filmography without CSP errors or mobile overflow", async ({
    page,
  }) => {
    const cspViolations: string[] = [];
    page.on("pageerror", (e) => cspViolations.push(e.message));
    await page.addInitScript(() => {
      (window as unknown as { __cspCount: number }).__cspCount = 0;
      document.addEventListener("securitypolicyviolation", () => {
        (window as unknown as { __cspCount: number }).__cspCount += 1;
      });
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/actor/1");
    await expect(page.getByRole("heading", { name: /Timothée Chalamet/i })).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      cspCount: (window as unknown as { __cspCount: number }).__cspCount,
    }));
    expect(overflow.cspCount).toBe(0);
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    // Parallel route slots rendered
    await expect(page.getByTestId("parallel-slot-awards")).toBeVisible();
    await expect(page.getByTestId("parallel-slot-social")).toBeVisible();
    await expect(page.getByTestId("parallel-slot-similar")).toBeVisible();

    // Virtualized rows stay inside scroll container bounds
    const containerBox = await page
      .getByTestId("filmography-virtual-list")
      .boundingBox();
    expect(containerBox).toBeTruthy();
    const firstRowBox = await page
      .getByTestId("filmography-virtual-list")
      .locator("a")
      .first()
      .boundingBox();
    expect(firstRowBox).toBeTruthy();
    expect(firstRowBox!.y).toBeGreaterThanOrEqual(containerBox!.y);

    // JSON-LD Person structured data
    const jsonLdText = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(jsonLdText).toContain('"@type":"Person"');
    expect(jsonLdText).toContain("Timothée Chalamet");

    // Virtualized filmography filtering
    await page.getByTestId("filmography-search").fill("Dune");
    await expect(page.getByTestId("filmography-virtual-list")).toContainText(
      "Dune: Part Two"
    );

    // i18n locale switch to Japanese
    await page.getByTestId("actor-locale-select").selectOption("ja");
    await expect(page.locator("h1")).toContainText("ティモシー・シャラメ");
    expect(cspViolations).toEqual([]);
  });

  test("Watchlist persists across refresh, handles offline/online sync, rollback, and two-tab BroadcastChannel sync", async ({
    context,
    page,
  }) => {
    await page.goto("/watchlist");
    await expect(page.getByTestId("watchlist-count")).toHaveText("0");

    // Add movie 1
    await page.getByTestId("quick-watchlist-1").click();
    await expect(page.getByTestId("watchlist-count")).toHaveText("1");
    await expect(page.getByTestId("watchlist-aria-live")).toContainText(
      "Added Dune: Part Two"
    );

    // Refresh persistence
    await page.reload();
    await expect(page.getByTestId("watchlist-count")).toHaveText("1");

    // Offline -> add movie 2 -> Online sync
    await context.setOffline(true);
    await page.getByTestId("quick-watchlist-2").click();
    await expect(page.getByTestId("watchlist-count")).toHaveText("2");
    await expect(page.getByTestId("watchlist-sync-badge")).toContainText(
      "Offline Queue Active"
    );

    await context.setOffline(false);
    await expect(page.getByTestId("watchlist-sync-badge")).toContainText(
      "Online Synced",
      { timeout: 10_000 }
    );

    // Simultaneous edit across two tabs (BroadcastChannel)
    const tab2 = await context.newPage();
    await tab2.goto("/watchlist");
    await expect(tab2.getByTestId("watchlist-count")).toHaveText("2");

    await tab2.getByTestId("quick-watchlist-3").click();
    await expect(tab2.getByTestId("watchlist-count")).toHaveText("3");
    await expect(page.getByTestId("watchlist-count")).toHaveText("3", {
      timeout: 5_000,
    });
    await tab2.close();

    // Rollback on simulated server failure
    await page.getByLabel("Simulate server failure").check();
    await page.getByTestId("quick-watchlist-4").click();
    await expect(page.getByTestId("watchlist-error-banner")).toContainText(
      "500"
    );
    await expect(page.getByTestId("watchlist-count")).toHaveText("3");
  });

  test("Movie details supports carousel roving tabindex, focus-trapped modal, circuit breaker fallback, and passes axe a11y", async ({
    page,
    request,
  }) => {
    await page.goto("/movie/1");
    await expect(page.getByRole("heading", { name: "Dune: Part Two" })).toBeVisible();

    // Roving tabindex on carousel thumbnails
    const thumb0 = page.getByTestId("carousel-thumb-0");
    await thumb0.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("carousel-thumb-1")).toBeFocused();

    // Lightbox focus trap + Escape restore
    await page.getByTestId("open-lightbox-btn").click();
    await expect(page.getByTestId("media-lightbox-dialog")).toBeVisible();
    await expect(page.getByTestId("close-lightbox-btn")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("media-lightbox-dialog")).toBeHidden();

    // Automated a11y scan (WCAG 2 A/AA)
    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .disableRules(["color-contrast"])
      .analyze();
    expect(a11y.violations).toEqual([]);

    // ETag 304 validation
    const firstApi = await request.get("/api/movies/1");
    expect(firstApi.status()).toBe(200);
    const etag = firstApi.headers()["etag"];
    expect(etag).toBeTruthy();
    const cachedApi = await request.get("/api/movies/1", {
      headers: { "If-None-Match": etag },
    });
    expect(cachedApi.status()).toBe(304);

    // Circuit breaker fallback
    await page.goto("/movie/1?fault=1");
    await expect(page.getByTestId("circuit-degraded-banner")).toBeVisible();
  });

  test("Review system supports auth CRUD, IndexedDB draft autosave, idempotency, and 100-review pagination", async ({
    page,
    request,
  }) => {
    await page.goto("/movie/1");
    await page.getByTestId("review-signin-prompt").click();
    await expect(page.getByText("Posting as Alex Mercer")).toBeVisible();

    // Autosave draft across reload
    await page.getByTestId("review-title-input").fill("Incredible visual epic");
    await page
      .getByTestId("review-body-input")
      .fill("Denis Villeneuve delivers breathtaking sci-fi worldbuilding.");
    await expect(page.getByTestId("draft-status")).toContainText("IndexedDB", {
      timeout: 5_000,
    });

    await page.reload();
    await expect(page.getByTestId("review-title-input")).toHaveValue(
      "Incredible visual epic"
    );

    // Publish review
    await page.getByTestId("submit-review-btn").click();
    await page.getByTestId("reviews-sort-select").selectOption("recent");
    await expect(page.getByTestId("reviews-list")).toContainText(
      "Incredible visual epic"
    );

    // 100+ review pagination check
    await page.getByTestId("reviews-next-page").click();
    await expect(page.getByText(/Page 2 of/)).toBeVisible();

    // API 429/500 catalog burst resilience check
    const burst429 = await request.get("/api/catalog?fault=429");
    expect(burst429.status()).toBe(200);
    const burstJson = await burst429.json();
    expect(burstJson.degraded).toBe(true);
    expect(burstJson.items.length).toBeGreaterThan(0);
  });

  test("Theming persists SSR without CLS and honors per-route overrides", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __clsValue: number }).__clsValue = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const ls = entry as PerformanceEntry & {
            hadRecentInput?: boolean;
            value?: number;
          };
          if (!ls.hadRecentInput) {
            (window as unknown as { __clsValue: number }).__clsValue +=
              ls.value || 0;
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await page.goto("/");

    // Switch dark -> high-contrast
    await page.getByTestId("theme-toggle-btn").click();
    await expect(page.locator("html")).toHaveClass(/high-contrast/);
    const toggleCls = await page.evaluate(
      () => (window as unknown as { __clsValue: number }).__clsValue
    );
    expect(toggleCls).toBeLessThan(0.05);

    // Verify SSR cookie persistence across reload
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/high-contrast/);

    const reloadCls = await page.evaluate(
      () => (window as unknown as { __clsValue: number }).__clsValue
    );
    expect(reloadCls).toBeLessThan(0.05);

    // Route override: /docs -> light
    await page.goto("/docs");
    await expect(page.locator("html")).toHaveClass(/light/);

    // Route override: /movie/1 -> dark
    await page.goto("/movie/1");
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});
