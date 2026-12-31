import { json, register, registration } from "@/lib/mcp/oauth";

export async function POST(request: Request) {
  const client = registration.safeParse(await request.json().catch(() => null));
  if (!client.success) return json({ error: "invalid_client_metadata" }, 400);
  return json(
    {
      ...client.data,
      client_id: await register(client.data),
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
    },
    201,
  );
}
