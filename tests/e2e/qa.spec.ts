import { expect, test, type Page } from "@playwright/test";
import { loginAsAdmin, resetLoginAttempts } from "./helpers";

/** ممیزی سبک دسترس‌پذیری بدون وابستگی خارجی: alt تصاویر، نام دسترس‌پذیر لینک/دکمه، برچسب کنترل‌ها، id تکراری و h1. */
async function collectA11yIssues(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const issues: string[] = [];
    const isHiddenFromA11y = (el: Element) => el.closest('[aria-hidden="true"]') !== null;
    const isRendered = (el: Element) => (el as HTMLElement).getClientRects().length > 0;
    const snippet = (el: Element) => el.outerHTML.replace(/\s+/g, " ").slice(0, 140);

    for (const img of Array.from(document.querySelectorAll("img"))) {
      if (!img.hasAttribute("alt")) issues.push(`تصویر بدون alt: ${snippet(img)}`);
    }

    const accessibleName = (el: Element): string => {
      const aria = el.getAttribute("aria-label")?.trim();
      if (aria) return aria;
      const labelledBy = el.getAttribute("aria-labelledby");
      if (labelledBy) {
        const fromIds = labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ")
          .trim();
        if (fromIds) return fromIds;
      }
      const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (text) return text;
      const imgAlt = el.querySelector("img[alt]")?.getAttribute("alt")?.trim();
      if (imgAlt) return imgAlt;
      const svgTitle = el.querySelector("svg title")?.textContent?.trim();
      if (svgTitle) return svgTitle;
      return el.getAttribute("title")?.trim() ?? "";
    };

    for (const el of Array.from(document.querySelectorAll("a[href], button"))) {
      if (isHiddenFromA11y(el) || !isRendered(el)) continue;
      if (!accessibleName(el)) issues.push(`لینک/دکمه بدون نام دسترس‌پذیر: ${snippet(el)}`);
    }

    for (const control of Array.from(
      document.querySelectorAll(
        "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]), select, textarea",
      ),
    )) {
      if (isHiddenFromA11y(control) || !isRendered(control)) continue;
      const id = control.getAttribute("id");
      const hasLabel =
        (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)) ||
        control.closest("label") ||
        control.getAttribute("aria-label")?.trim() ||
        control.getAttribute("aria-labelledby") ||
        control.getAttribute("title")?.trim();
      if (!hasLabel) issues.push(`کنترل بدون برچسب: ${snippet(control)}`);
    }

    const ids = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const id of ids) {
      if (seen.has(id) && !reported.has(id)) {
        issues.push(`id تکراری: ${id}`);
        reported.add(id);
      }
      seen.add(id);
    }

    const h1Count = document.querySelectorAll("h1").length;
    if (h1Count !== 1) issues.push(`تعداد h1 باید ۱ باشد؛ ${h1Count} یافت شد`);

    return issues;
  });
}

const PUBLIC_PAGES = ["/", "/news", "/announcements", "/events", "/fields/ict", "/admin/login"];

test.describe("QA نهایی — امنیت، SEO، دسترس‌پذیری و ترجیح حرکت", () => {
  test("سربرگ‌های امنیتی روی صفحات عمومی و پنل اعمال می‌شوند", async ({ request }) => {
    for (const path of ["/", "/news", "/admin/login"]) {
      const res = await request.get(path, { maxRedirects: 0 });
      const headers = res.headers();
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["x-frame-options"], path).toBe("DENY");
      expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
      expect(headers["permissions-policy"], path).toBe("camera=(), microphone=(), geolocation=()");
      expect(headers["cross-origin-opener-policy"], path).toBe("same-origin");
      expect(headers["x-powered-by"], path).toBeUndefined();
    }
    const login = await request.get("/admin/login");
    expect(login.headers()["cache-control"]).toContain("no-store");
  });

  test("SEO و Open Graph: canonical، og:url، og:image و noindex پنل", async ({ page }) => {
    // NEXT_PUBLIC_SITE_URL در زمان build درج می‌شود؛ مبدأ را از خود canonical می‌خوانیم.
    await page.goto("/");
    const homeCanonical = page.locator('link[rel="canonical"]');
    await expect(homeCanonical).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
    const origin = new URL((await homeCanonical.getAttribute("href"))!).origin;
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /دانشگاه ملی مهارت/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/images\/og-cover\.png$/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

    await page.goto("/news");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${origin}/news`);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", `${origin}/news`);

    const newsHref = await page.locator("main article h3 a").first().getAttribute("href");
    expect(newsHref).toMatch(/^\/news\/.+/);
    await page.goto(newsHref!);
    const detailCanonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(detailCanonical).toBeTruthy();
    expect(new URL(detailCanonical!).origin).toBe(origin);
    expect(decodeURIComponent(new URL(detailCanonical!).pathname)).toBe(decodeURIComponent(newsHref!));
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
    const detailOgUrl = await page.locator('meta[property="og:url"]').getAttribute("content");
    expect(detailOgUrl).toBeTruthy();
    expect(decodeURIComponent(new URL(detailOgUrl!).pathname)).toBe(decodeURIComponent(newsHref!));

    await page.goto("/admin/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /nofollow/);
  });

  test("لینک پرش به محتوای اصلی در سایت عمومی و پنل با کیبورد کار می‌کند", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "رفتن به محتوای اصلی" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator("main#main")).toBeVisible();

    await resetLoginAttempts();
    await loginAsAdmin(page);
    await page.goto("/admin/dashboard");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "رفتن به محتوای اصلی" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#admin-main$/);
    await expect(page.locator("main#admin-main")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("صفحات عمومی و ورود: alt تصاویر، نام کنترل‌ها، برچسب فرم‌ها، id یکتا و یک h1", async ({ page }) => {
    for (const path of PUBLIC_PAGES) {
      await page.goto(path);
      const issues = await collectA11yIssues(page);
      expect(issues, `صفحه ${path}`).toEqual([]);
    }
  });

  test("صفحات نمونه پنل: نام کنترل‌ها، برچسب فرم‌ها، id یکتا و یک h1", async ({ page }) => {
    await resetLoginAttempts();
    await loginAsAdmin(page);
    for (const path of ["/admin/dashboard", "/admin/news", "/admin/news/new", "/admin/profile", "/admin/logs"]) {
      await page.goto(path);
      const issues = await collectA11yIssues(page);
      expect(issues, `صفحه ${path}`).toEqual([]);
    }
  });

  test("کاهش حرکت: با prefers-reduced-motion انیمیشن‌ها و ترنزیشن‌ها غیرفعال می‌شوند", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const result = await page.evaluate(() => {
      const reveal = document.querySelector(".reveal-up");
      const button = document.querySelector('header button[aria-label^="تغییر"]');
      const revealStyle = reveal ? getComputedStyle(reveal) : null;
      const buttonStyle = button ? getComputedStyle(button) : null;
      return {
        revealAnimation: revealStyle?.animationName ?? null,
        revealOpacity: revealStyle?.opacity ?? null,
        buttonTransitionSeconds: buttonStyle ? parseFloat(buttonStyle.transitionDuration) : null,
      };
    });
    expect(result.revealAnimation).toBe("none");
    expect(result.revealOpacity).toBe("1");
    expect(result.buttonTransitionSeconds).not.toBeNull();
    expect(result.buttonTransitionSeconds!).toBeLessThan(0.001);
  });
});
