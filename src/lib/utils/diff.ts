export type DiffEntry = { key: string; before: unknown; after: unknown };

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** تفاوت سطح‌اول دو شیء (برای ثبت و نمایش در AuditLog). */
export function diffObjects(before: unknown, after: unknown): DiffEntry[] {
  const b = (before && typeof before === "object" ? before : {}) as Record<string, unknown>;
  const a = (after && typeof after === "object" ? after : {}) as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)]));
  return keys.filter((k) => !same(b[k], a[k])).map((key) => ({ key, before: b[key], after: a[key] }));
}
