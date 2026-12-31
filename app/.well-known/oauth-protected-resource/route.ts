import { origin, resource } from "@/lib/mcp/auth";
import { scopes } from "@/lib/mcp/oauth";

export function GET() {
  return Response.json({
    resource: resource(),
    authorization_servers: [origin()],
    scopes_supported: scopes,
    bearer_methods_supported: ["header"],
  });
}
