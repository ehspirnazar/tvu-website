import { constants, existsSync } from "node:fs";
import { access } from "node:fs/promises";
import { LOCAL_ENV_PATH, getValidatedMongoUri, loadProjectEnv } from "./lib/load-env";
import { connectScriptDb, disconnectScriptDb, getServerInfo } from "./lib/db";
import { SCRIPT_MODELS } from "./lib/indexes";
import { getDefaultStorageRoot } from "../src/lib/storage/config";
import { AdminUser, SiteSettings } from "../src/models";
import { getAppMode, getMongoUri, EnvError } from "../src/lib/env";

type Check = { label: string; ok: boolean; warn?: boolean; detail: string };
const checks: Check[] = [];

function record(label: string, ok: boolean, detail: string, warn = false): void {
  checks.push({ label, ok, detail, warn });
}

function normalizeIndexKey(key: Record<string, unknown>): string {
  return Object.entries(key)
    .map(([k, v]) => `${k}:${v === "text" ? "text" : Number(v)}`)
    .sort()
    .join(",");
}

async function checkIndexes(): Promise<void> {
  const db = SCRIPT_MODELS[0].db;
  if (!db) {
    record("Indexes", false, "Database connection is not available.");
    return;
  }
  let missing = 0;
  const existingCollections = new Set((await db.listCollections()).map((c) => c.name));
  for (const model of SCRIPT_MODELS) {
    const collection = db.collection(model.collection.collectionName);
    const collectionExists = existingCollections.has(collection.collectionName);
    if (!collectionExists) {
      missing += model.schema.indexes().length;
      continue;
    }
    const actual = await collection.indexes();
    const expected = model.schema.indexes() as Array<[Record<string, unknown>, Record<string, unknown>]>;
    for (const [fields, options] of expected) {
      const isText = Object.values(fields).some((v) => v === "text");
      const key = normalizeIndexKey(fields);
      const wantUnique = options.unique === true;
      const wantedName = typeof options.name === "string" ? options.name : undefined;
      const found = actual.some((idx) => {
        // MongoDB stores text indexes with _fts/_ftsx keys; verify them using the explicit index name.
        if (isText) {
          const idxText = Object.values((idx.key ?? {}) as Record<string, unknown>).includes("text");
          if (!idxText) return false;
          return wantedName ? idx.name === wantedName : true;
        }
        const idxKey = normalizeIndexKey((idx.key ?? {}) as Record<string, unknown>);
        const idxUnique = idx.unique === true;
        return idxKey === key && (!wantUnique || idxUnique);
      });
      if (!found) missing++;
    }
  }
  record(
    "Indexes",
    missing === 0,
    missing === 0 ? "All defined indexes are present." : `${missing} defined ${missing === 1 ? "index is" : "indexes are"} missing; run npm run setup.`,
  );
}

async function main(): Promise<void> {
  // Doctor is read-only: it never creates or modifies anything.
  loadProjectEnv();

  let mode: "local" | "demo";
  try {
    mode = getAppMode();
  } catch (err) {
    record("APP_MODE", false, err instanceof Error ? err.message : "Invalid APP_MODE value.");
    return;
  }

  record(
    ".env.local file",
    existsSync(LOCAL_ENV_PATH),
    existsSync(LOCAL_ENV_PATH) ? "Present." : "Not found; npm run setup will create it.",
    true,
  );

  const [major] = process.versions.node.split(".").map(Number);
  record("Node.js version", Number.isFinite(major) && major >= 22, `Current version: ${process.versions.node}`);

  if (mode === "demo") {
    const images = ["news-forum.svg", "news-ict.svg", "news-registration.svg", "news-factory.svg", "news-call.svg", "news-safety.svg"];
    const missingImages = images.filter((f) => !existsSync(`${process.cwd()}/public/images/${f}`));
    record(
      "Demo static images",
      missingImages.length === 0,
      missingImages.length === 0 ? "Sample public images are present." : `Missing images: ${missingImages.join(", ")}`,
    );
    record("Database", true, "APP_MODE=demo; MongoDB is not required.");
    return;
  }

  const storageRoot = getDefaultStorageRoot();
  let storageOk = false;
  let storageDetail = "The storage/uploads directory does not exist or is not writable; run npm run setup.";
  if (existsSync(storageRoot)) {
    try {
      await access(storageRoot, constants.W_OK);
      storageOk = true;
      storageDetail = "storage/uploads is writable.";
    } catch {
      // Keep the default error message.
    }
  }
  record("Media storage", storageOk, storageDetail);

  let uri: string | null = null;
  try {
    uri = getMongoUri();
  } catch (err) {
    record("MONGODB_URI", false, err instanceof EnvError ? err.message : "Invalid MONGODB_URI.");
  }
  if (uri) {
    try {
      uri = getValidatedMongoUri();
      record("Database target", true, "Standalone MongoDB at 127.0.0.1:27017 with database tvu_website_v2.");
    } catch (err) {
      record("Database target", false, err instanceof Error ? err.message : "Invalid database target.");
      uri = null;
    }
  }

  if (uri) {
    try {
      await connectScriptDb(uri);
      try {
        const server = await getServerInfo();
        record("MongoDB", true, `Connection established — MongoDB ${server.version}`);
        record(
          "MongoDB architecture",
          !server.isReplicaSet,
          server.isReplicaSet ? "Replica Set detected; MongoDB must run in standalone mode." : "Standalone mode confirmed.",
        );

        await checkIndexes();

        const superCount = await AdminUser.countDocuments({ role: "SUPER_ADMIN" });
        const superAdmin = await AdminUser.findOne({ role: "SUPER_ADMIN" }).select("username isActive").lean<{ username: string; isActive: boolean } | null>();
        const adminOk = superCount === 1 && !!superAdmin?.isActive;
        record(
          "Primary super admin",
          adminOk,
          adminOk
            ? `Account "${superAdmin!.username}" is active.`
            : superCount === 0
              ? "No SUPER_ADMIN account exists; run npm run setup."
              : superCount > 1
                ? "More than one SUPER_ADMIN account exists."
                : "The SUPER_ADMIN account is inactive.",
        );

        const settings = await SiteSettings.exists({ _id: "site" });
        record(
          "Site settings",
          !!settings,
          settings ? "SiteSettings document exists." : "SiteSettings document is missing; run npm run setup or npm run db:seed.",
          true,
        );
      } finally {
        await disconnectScriptDb();
      }
    } catch (err) {
      record("MongoDB", false, err instanceof Error ? err.message : "Failed to connect to MongoDB.");
    }
  }
}

main()
  .catch((err) => {
    console.error("✖ doctor failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .then(() => {
    if (checks.length === 0) return;
    let failed = 0;
    for (const c of checks) {
      const symbol = c.ok ? (c.warn ? "•" : "✔") : "✖";
      console.log(`${symbol} ${c.label}: ${c.detail}`);
      if (!c.ok) failed++;
    }
    console.log("");
    if (failed > 0) {
      console.error(`✖ ${failed} ${failed === 1 ? "check" : "checks"} failed.`);
      process.exitCode = 1;
    } else {
      console.log("✔ All checks passed.");
    }
  });
