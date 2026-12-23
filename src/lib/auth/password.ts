import "server-only";
import { hashPassword, verifyPassword } from "./password-core";

export { hashPassword, verifyPassword };

let dummyHash: Promise<string> | undefined;
/** برای یکسان‌سازی زمان پاسخ، وقتی کاربر وجود ندارد یک verify ساختگی انجام می‌شود. */
export async function burnVerify(plain: string): Promise<void> {
  dummyHash ??= hashPassword("timing-equalizer-not-a-real-password-1");
  await verifyPassword(await dummyHash, plain);
}
