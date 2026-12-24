import { SiteSettings } from "../../src/models";

/** سند یگانه تنظیمات سایت را بدون بازنویسی مقادیر موجود تضمین می‌کند. */
export async function ensureSiteSettings(): Promise<void> {
  await SiteSettings.updateOne(
    { _id: "site" },
    {
      $setOnInsert: {
        _id: "site",
        siteName: "دانشگاه ملی مهارت",
        sectionImages: { hero: null, news: null, fields: null, services: null },
        primaryPalette: "blueprint",
        lastAuditId: null,
        appliedAuditIds: [],
      },
    },
    { upsert: true, setDefaultsOnInsert: true },
  );
}
