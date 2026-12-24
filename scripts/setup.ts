import { existsSync, mkdirSync } from "node:fs";
import { ensureLocalEnvFile, getValidatedMongoUri, loadProjectEnv } from "./lib/load-env";
import { connectScriptDb, disconnectScriptDb, getServerInfo } from "./lib/db";
import { ensureScriptIndexes } from "./lib/indexes";
import { ensurePrimarySuperAdmin } from "./lib/bootstrap-admin";
import { ensureSiteSettings } from "./lib/site-settings";
import { getDefaultStorageRoot } from "../src/lib/storage/config";

function checkNodeVersion(): void {
  const [major] = process.versions.node.split(".").map(Number);
  if (!Number.isFinite(major) || major < 22) {
    throw new Error(`Node.js version 22 or higher is required (current version: ${process.versions.node}).`);
  }
}

async function main(): Promise<void> {
  checkNodeVersion();

  const envFile = ensureLocalEnvFile();
  console.log(envFile.created ? "✔ Created .env.local." : "• .env.local already exists; no changes were made.");

  loadProjectEnv();
  if ((process.env.APP_MODE ?? "local").trim().toLowerCase() === "demo") {
    throw new Error("APP_MODE=demo is not supported by setup; run setup in local mode with MongoDB.");
  }

  const uri = getValidatedMongoUri();
  const storageRoot = getDefaultStorageRoot();
  if (!existsSync(storageRoot)) mkdirSync(storageRoot, { recursive: true });
  console.log("✔ Local media storage directory is ready (storage/uploads).");

  await connectScriptDb(uri);
  try {
    const server = await getServerInfo();
    if (server.isReplicaSet) {
      throw new Error("MongoDB is running as a Replica Set; V2 architecture supports standalone MongoDB only.");
    }
    console.log(`✔ Connected to MongoDB ${server.version} (standalone).`);

    await ensureScriptIndexes();
    console.log("✔ Collection indexes created and verified.");

    const admin = await ensurePrimarySuperAdmin({ interactive: true });
    if (admin.created) {
      console.log(`✔ SUPER_ADMIN account created with username "${admin.username}".`);
      if (admin.mustChangePassword) console.log("• Password change is required at first login.");
    } else {
      console.log(`• SUPER_ADMIN account "${admin.username}" already exists; no changes were made.`);
    }

    await ensureSiteSettings();
    console.log("✔ Default site settings verified.");
  } finally {
    await disconnectScriptDb();
  }

  console.log("");
  console.log("Next: npm run doctor  ->  npm run db:seed  ->  npm run dev");
}

main().catch((err) => {
  console.error("✖ setup failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
