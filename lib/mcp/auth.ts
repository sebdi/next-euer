import { createHash, randomBytes } from "node:crypto";
import { decode } from "next-auth/jwt";
import { isAllowedGitHubUserId } from "@/lib/auth/allowlist";
import { getPrisma } from "@/lib/prisma";

export function origin() {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(
    process.env.AUTH_URL ||
      (host ? `https://${host}` : "http://localhost:3000"),
  ).origin;
}

export const resource = () => origin() + "/api/mcp";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("base64url");
export const credential = (kind: string) =>
  `euer_${kind}_${randomBytes(32).toString("base64url")}`;

export async function authenticate(headers: Headers) {
  const token = /^Bearer +([^\s]+)$/i.exec(
    headers.get("authorization") ?? "",
  )?.[1];
  if (!token) return null;
  if (/^euer_(pat|at)_[\w-]{43}$/.test(token)) {
    const grant = await getPrisma().mcpGrant.findUnique({
      where: {
        accessHash: digest(token),
        resource: resource(),
        accessUntil: { gt: new Date() },
        expiresAt: { gt: new Date() },
      },
      select: { githubId: true, readOnly: true },
    });
    return grant && isAllowedGitHubUserId(grant.githubId) ? grant : null;
  }

  // Auth.js uses the session cookie name as the encrypted JWT's salt.
  const secret = process.env.AUTH_SECRET;
  if (!secret || token.split(".").length !== 5) return null;
  const salt =
    (origin().startsWith("https:") ? "__Secure-" : "") + "authjs.session-token";
  const session = await decode({ token, secret, salt }).catch(() => null);
  if (
    !session?.exp ||
    session.exp <= Date.now() / 1000 ||
    typeof session.githubId !== "string" ||
    !isAllowedGitHubUserId(session.githubId)
  )
    return null;
  return { githubId: session.githubId, readOnly: false };
}
