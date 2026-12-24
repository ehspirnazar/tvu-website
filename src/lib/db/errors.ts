/** تشخیص خطای تکراری بودن کلید یکتای MongoDB (E11000) بدون وابستگی به ORM یا کتابخانه دیگر. */
export function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { code?: unknown; cause?: unknown; errorResponse?: unknown };
  if (e.code === 11000 || e.code === 11001) return true;
  if (e.cause && isDuplicateKeyError(e.cause)) return true;
  if (e.errorResponse && typeof e.errorResponse === "object") {
    const code = (e.errorResponse as { code?: unknown }).code;
    if (code === 11000) return true;
  }
  return false;
}
