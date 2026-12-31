import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { encode } from "next-auth/jwt";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { POST } from "@/app/api/mcp/route";
import { POST as register } from "@/app/oauth/register/route";
import { POST as token } from "@/app/oauth/token/route";
import { authenticate, credential, digest, resource } from "@/lib/mcp/auth";
import { authorize, consentRedirect } from "@/lib/mcp/oauth";
import { getPrisma } from "@/lib/prisma";

let db: PGlite;
let socket: PGLiteSocketServer;
const secret = "test-only".repeat(5);
beforeAll(async () => {
  db = await PGlite.create();
  for (const dir of readdirSync("prisma/migrations")
    .sort()
    .filter((d) => /^\d/.test(d))) {
    await db.exec(
      readFileSync(`prisma/migrations/${dir}/migration.sql`, "utf8"),
    );
  }
  socket = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1" });
  await socket.start();
  vi.stubEnv(
    "DATABASE_URL",
    `postgres://postgres:postgres@${socket.getServerConn()}/postgres`,
  );
  vi.stubEnv("AUTH_URL", "https://example.org");
  vi.stubEnv("AUTH_SECRET", secret);
  vi.stubEnv("GITHUB_ALLOWED_USER_ID", "42");
}, 20000);
afterAll(async () => {
  if (socket) {
    await getPrisma().$disconnect();
    await socket.stop();
  }
  await db?.close();
  vi.unstubAllEnvs();
});

function rpc(
  bearer: string,
  method = "tools/list",
  params = {},
  origin?: string,
) {
  return POST(
    new Request(resource(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...(origin ? { Origin: origin } : {}),
        ...(bearer ? { Authorization: "Bearer " + bearer } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
}

async function result(bearer: string, method?: string, params?: object) {
  const res = await rpc(bearer, method, params);
  const text = await res.text();
  expect(res.status, text).toBe(200);
  return JSON.parse(text.startsWith("event:") ? text.split("data: ")[1] : text)
    .result;
}

it("challenges unauthenticated clients and checks the origin and GitHub allowlist", async () => {
  const res = await rpc("");
  expect(res.status).toBe(401);
  expect(res.headers.get("www-authenticate")).toContain(
    "https://example.org/.well-known/oauth-protected-resource/api/mcp",
  );
  expect((await rpc("", undefined, {}, "https://other.example")).status).toBe(
    403,
  );
  const session = (githubId: string) =>
    encode({
      secret,
      salt: "__Secure-authjs.session-token",
      token: { githubId },
    });
  expect((await rpc(await session("1"))).status).toBe(401);
  const init = await result(await session("42"), "initialize", {
    protocolVersion: "2025-11-25",
    capabilities: {},
    clientInfo: { name: "test", version: "1" },
  });
  expect(init.serverInfo.name).toBe("next-euer");
});

it("limits read-only tokens, including direct calls, and rejects expired or revoked tokens", async () => {
  const pat = credential("pat");
  const expiresAt = new Date(Date.now() + 60000);
  const grant = await getPrisma().mcpGrant.create({
    data: {
      name: "test",
      githubId: "42",
      resource: resource(),
      accessHash: digest(pat),
      readOnly: true,
      expiresAt,
      accessUntil: expiresAt,
    },
  });
  const { tools } = await result(pat);
  expect(tools.map((t: { name: string }) => t.name)).not.toContain(
    "create_transaction",
  );
  const denied = await rpc(pat, "tools/call", {
    name: "create_transaction",
    arguments: {},
  });
  expect(await denied.text()).toMatch(/not found|Unknown tool/i);
  await getPrisma().mcpGrant.update({
    where: { id: grant.id },
    data: { expiresAt: new Date(0) },
  });
  expect((await rpc(pat)).status).toBe(401);
  await getPrisma().mcpGrant.delete({ where: { id: grant.id } });
  expect((await rpc(pat)).status).toBe(401);
});

it("binds codes to the registered callback, PKCE and resource, rotates refresh tokens and books in cents", async () => {
  const redirect_uri = "http://127.0.0.1:8080/callback";
  const registration = await register(
    new Request("https://example.org/oauth/register", {
      method: "POST",
      body: JSON.stringify({ redirect_uris: [redirect_uri] }),
    }),
  );
  const { client_id } = await registration.json();
  const code_verifier = "a".repeat(64);
  const params = {
    client_id,
    redirect_uri,
    response_type: "code",
    code_challenge: digest(code_verifier),
    code_challenge_method: "S256",
    state: "test-state",
    scope: "euer:read euer:write offline_access",
    resource: resource(),
  };
  expect(
    await authorize({ ...params, redirect_uri: "https://other.example" }),
  ).toBeNull();
  expect(await authorize({ ...params, client_id: client_id + "x" })).toBeNull();
  const approved = await authorize(params);
  expect(approved).toBeTruthy();
  const denied = new URL(await consentRedirect(approved!, "42", false));
  expect(denied.searchParams.get("error")).toBe("access_denied");
  expect(denied.searchParams.has("code")).toBe(false);
  const redirect = new URL(await consentRedirect(approved!, "42", true));
  expect(redirect.searchParams.get("state")).toBe(params.state);
  const code = redirect.searchParams.get("code")!;
  const exchange = (fields: Record<string, string>) =>
    token(
      new Request("https://example.org/oauth/token", {
        method: "POST",
        body: new URLSearchParams({ client_id, ...fields }),
      }),
    );
  const request = {
    code,
    redirect_uri,
    code_verifier,
    grant_type: "authorization_code",
  };
  expect(
    (await exchange({ ...request, code_verifier: "b".repeat(64) })).status,
  ).toBe(400);
  expect(
    (await exchange({ ...request, resource: "https://other.example" })).status,
  ).toBe(400);
  const limited = await authorize({ ...params, scope: "euer:read" });
  const oneHour = new URL(await consentRedirect(limited!, "42", true));
  const readOnly = await (
    await exchange({ ...request, code: oneHour.searchParams.get("code")! })
  ).json();
  expect(readOnly.scope).toBe("euer:read");
  expect(readOnly.refresh_token).toBeUndefined();
  const issued = await (await exchange(request)).json();
  expect((await exchange(request)).status).toBe(400);
  const refresh = {
    grant_type: "refresh_token",
    refresh_token: issued.refresh_token,
  };
  const rotated = await (await exchange(refresh)).json();
  expect((await exchange(refresh)).status).toBe(400);
  expect(
    await authenticate(
      new Headers({ authorization: "Bearer " + issued.access_token }),
    ),
  ).toBeNull();
  const call = async (name: string, args = {}) =>
    JSON.parse(
      (
        await result(rotated.access_token, "tools/call", {
          name,
          arguments: args,
        })
      ).content[0].text,
    );
  const [{ id: businessId }] = await call("list_businesses");
  await call("create_transaction", {
    businessId,
    booking: {
      typ: "einnahme",
      datum: "2026-01-02",
      betragCent: 1234,
      kategorieId: "",
      konto: "",
      bezeichnung: "Test",
    },
  });
  expect(
    await call("get_year_totals", { year: 2026, businessId }),
  ).toMatchObject({ incomeCents: 1234, profitCents: 1234 });
});
