import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import { isAllowedGitHubUserId } from "@/lib/auth/allowlist";
import { getPrisma } from "@/lib/prisma";
import { credential, digest, origin, resource } from "./auth";

export const scopes = ["euer:read", "euer:write", "offline_access"];
export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const redirectUri = z
  .string()
  .max(512)
  .refine((value) => {
    if (!URL.canParse(value) || value.includes("#") || /[\s\\]/.test(value))
      return false;
    const url = new URL(value);
    return (
      !url.username &&
      !url.password &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
    );
  });

export const registration = z.object({
  client_name: z.string().trim().min(1).max(100).default("MCP Client"),
  redirect_uris: z.array(redirectUri).min(1).max(10),
  token_endpoint_auth_method: z.literal("none").default("none"),
});

// Signed public client metadata keeps unauthenticated registration stateless.
function clientKey() {
  if (!process.env.AUTH_SECRET) throw new Error("AUTH_SECRET is required");
  return new TextEncoder().encode(process.env.AUTH_SECRET);
}

export function register(client: z.infer<typeof registration>) {
  return new SignJWT(client)
    .setProtectedHeader({ alg: "HS256", typ: "euer-client+jwt" })
    .setIssuer(origin())
    .setAudience("euer-client")
    .setIssuedAt()
    .sign(clientKey());
}

const authorization = z.object({
  response_type: z.literal("code"),
  client_id: z.string().max(10000),
  redirect_uri: redirectUri,
  code_challenge_method: z.literal("S256"),
  code_challenge: z.string().regex(/^[\w-]{43}$/),
  resource: z
    .string()
    .refine((value) => value === resource())
    .optional(),
  state: z.string().max(2048).optional(),
  scope: z
    .string()
    .default("euer:read")
    .transform((s) => s.split(/ +/))
    .refine(
      (items) =>
        items.every((s) => scopes.includes(s)) && items.includes("euer:read"),
    ),
});

export async function authorize(params: unknown) {
  const parsed = authorization.safeParse(params);
  if (!parsed.success) return null;
  const request = parsed.data;
  const verified = await jwtVerify(request.client_id, clientKey(), {
    issuer: origin(),
    audience: "euer-client",
    algorithms: ["HS256"],
    typ: "euer-client+jwt",
  }).catch(() => null);
  const client = registration.safeParse(verified?.payload);
  if (
    !client.success ||
    !client.data.redirect_uris.includes(request.redirect_uri)
  )
    return null;
  return { ...request, name: client.data.client_name };
}

export async function consentRedirect(
  request: NonNullable<Awaited<ReturnType<typeof authorize>>>,
  githubId: string,
  allowed: boolean,
) {
  const url = new URL(request.redirect_uri);
  if (request.state != null) url.searchParams.set("state", request.state);
  if (!allowed) {
    url.searchParams.set("error", "access_denied");
    return url.href;
  }
  const code = credential("code");
  await getPrisma().mcpGrant.create({
    data: {
      name: request.name,
      githubId,
      readOnly: !request.scope.includes("euer:write"),
      offline: request.scope.includes("offline_access"),
      resource: resource(),
      clientId: request.client_id,
      redirectUri: request.redirect_uri,
      challenge: request.code_challenge,
      codeHash: digest(code),
      expiresAt: new Date(Date.now() + 300000),
    },
  });
  url.searchParams.set("code", code);
  return url.href;
}

export async function exchange(params: URLSearchParams) {
  const grant = params.get("grant_type");
  const clientId = params.get("client_id");
  const invalid = () => json({ error: "invalid_grant" }, 400);
  if (params.has("resource") && params.get("resource") !== resource())
    return json({ error: "invalid_target" }, 400);
  if (!clientId) return json({ error: "invalid_client" }, 400);
  let match;
  if (grant === "authorization_code") {
    const verifier = params.get("code_verifier");
    const redirectUri = params.get("redirect_uri");
    if (!verifier || !/^[\w.~-]{43,128}$/.test(verifier) || !redirectUri)
      return invalid();
    match = {
      codeHash: digest(params.get("code") ?? ""),
      challenge: digest(verifier),
      redirectUri,
    };
  } else if (grant === "refresh_token") {
    match = { refreshHash: digest(params.get("refresh_token") ?? "") };
  } else return json({ error: "unsupported_grant_type" }, 400);

  const db = getPrisma().mcpGrant;
  const where = {
    ...match,
    clientId,
    resource: resource(),
    expiresAt: { gt: new Date() },
  };
  const row = await db.findFirst({ where });
  if (!row || !isAllowedGitHubUserId(row.githubId)) return invalid();

  const access = credential("at");
  const refresh = row.offline ? credential("rt") : undefined;
  const expiresAt =
    grant === "authorization_code"
      ? new Date(Date.now() + (row.offline ? 30 * 86400000 : 3600000))
      : row.expiresAt;
  const seconds = Math.min(
    3600,
    Math.floor((expiresAt.getTime() - Date.now()) / 1000),
  );
  if (seconds <= 0) return invalid();
  // Compare and swap so concurrent exchanges cannot reuse a code or refresh token.
  const result = await db.updateMany({
    where: { ...where, id: row.id },
    data: {
      codeHash: null,
      challenge: null,
      accessHash: digest(access),
      refreshHash: refresh ? digest(refresh) : null,
      expiresAt,
      accessUntil: new Date(Date.now() + seconds * 1000),
    },
  });
  if (!result.count) return invalid();
  return json({
    access_token: access,
    refresh_token: refresh,
    token_type: "Bearer",
    expires_in: seconds,
    scope: [
      "euer:read",
      ...(!row.readOnly ? ["euer:write"] : []),
      ...(row.offline ? ["offline_access"] : []),
    ].join(" "),
  });
}
