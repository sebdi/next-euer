import { exchange, json } from "@/lib/mcp/oauth";

export async function POST(request: Request) {
  if (
    !request.headers
      .get("content-type")
      ?.startsWith("application/x-www-form-urlencoded")
  )
    return json({ error: "invalid_request" }, 400);
  const params = new URLSearchParams(await request.text());
  if (new Set(params.keys()).size !== params.size)
    return json({ error: "invalid_request" }, 400);
  return exchange(params);
}
