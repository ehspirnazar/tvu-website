/**
 * ساخت نقش و کاربران MongoDB برای پروژه TVU (قابل تکرار / idempotent).
 *
 * اجرا روی نمونه‌ای که تازه Replica Set آن initiate شده و احراز هویت هنوز فعال نشده است:
 *   $env:TVU_APP_PASSWORD="..."
 *   $env:TVU_MIGRATOR_PASSWORD="..."
 *   $env:TVU_ADMIN_PASSWORD="..."
 *   mongosh --quiet --port 27018 scripts/mongo-init.js
 * اگر احراز هویت فعال است، همین اسکریپت را با نشانی کاربر root (MONGODB_ADMIN_URL) اجرا کنید.
 */
const appPass = process.env.TVU_APP_PASSWORD;
const migratorPass = process.env.TVU_MIGRATOR_PASSWORD;
const adminPass = process.env.TVU_ADMIN_PASSWORD;

if (!appPass || !migratorPass || !adminPass) {
  print("✖ متغیرهای TVU_APP_PASSWORD، TVU_MIGRATOR_PASSWORD و TVU_ADMIN_PASSWORD را تنظیم کنید.");
  quit(1);
}

const appDb = db.getSiblingDB("tvu");
const adminDb = db.getSiblingDB("admin");
const rw = ["find", "insert", "update", "remove"];

let hasRole = false;
try {
  hasRole = !!appDb.getRole("tvuApp");
} catch {
  hasRole = false;
}

if (!hasRole) {
  appDb.createRole({
    role: "tvuApp",
    privileges: [
      { resource: { db: "tvu", collection: "AdminUser" }, actions: rw },
      { resource: { db: "tvu", collection: "Category" }, actions: rw },
      { resource: { db: "tvu", collection: "News" }, actions: rw },
      { resource: { db: "tvu", collection: "LoginAttempt" }, actions: rw },
      // AuditLog فقط قابل خواندن و افزودن است؛ اصلاح و حذف در سطح نقش کاربر Runtime مسدود است.
      { resource: { db: "tvu", collection: "AuditLog" }, actions: ["find", "insert"] },
      { resource: { db: "tvu", collection: "" }, actions: ["listCollections", "listIndexes"] },
    ],
    roles: [],
  });
  print("✔ نقش tvuApp ساخته شد.");
} else {
  print("• نقش tvuApp از قبل وجود دارد.");
}

function ensureUser(targetDb, user, password, roles) {
  let exists = false;
  try {
    exists = !!(targetDb.getUser(user) || targetDb.getUser(user, { showPrivileges: true }));
  } catch {
    exists = false;
  }
  if (exists) {
    print(`• کاربر ${user} از قبل وجود دارد.`);
    return;
  }
  targetDb.createUser({ user, pwd: password, roles });
  print(`✔ کاربر ${user} ساخته شد.`);
}

ensureUser(appDb, "tvu_app", appPass, [{ role: "tvuApp", db: "tvu" }]);
ensureUser(appDb, "tvu_migrator", migratorPass, [{ role: "dbOwner", db: "tvu" }]);
ensureUser(adminDb, "tvu_admin", adminPass, [{ role: "root", db: "admin" }]);
