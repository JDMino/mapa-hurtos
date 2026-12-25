import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { closeDb } from "./lib/db.ts";
import { loadEnv } from "./lib/env.ts";

// .env vive en la raíz del monorepo; npm workspaces ejecuta el script desde apps/api.
loadDotenv({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

const env = loadEnv();

const server = serve({ fetch: createApp().fetch, port: env.PORT });
console.log(`API listening on http://localhost:${env.PORT}`);

async function shutdown(signal: string) {
  console.log(`Shutting down (${signal})...`);
  server.close();
  await closeDb();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
