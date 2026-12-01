import "dotenv/config";
import { defineConfig } from "prisma/config";

function migrationDatabaseUrl(): string {
  const directUrl = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED;
  if (directUrl) return directUrl;

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return "postgresql://postgres:postgres@127.0.0.1:5432/nexteuer";

  // Prisma Migrate uses a session-level advisory lock. Bypass Neon's transaction pooler.
  if (!URL.canParse(databaseUrl)) return databaseUrl;
  const url = new URL(databaseUrl);
  if (/^ep-[^.]+-pooler\.(?:[^.]+\.)+neon\.tech$/i.test(url.hostname)) {
    url.hostname = url.hostname.replace(/-pooler\./i, ".");
    url.searchParams.delete("pgbouncer");
    return url.toString();
  }
  return databaseUrl;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: migrationDatabaseUrl(),
  },
});
