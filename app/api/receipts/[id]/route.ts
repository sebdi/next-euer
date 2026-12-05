import { getAuthorizedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/prisma";
import { transactionIdSchema } from "@/lib/validation";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAuthorizedUser())) return new Response(null, { status: 401 });

  const id = transactionIdSchema.safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 404 });

  const receipt = await getPrisma().receipt.findUnique({ where: { id: id.data } });
  if (!receipt) return new Response(null, { status: 404 });

  const filename = encodeURIComponent(receipt.filename).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return new Response(new Uint8Array(receipt.content), {
    headers: {
      "Content-Type": receipt.contentType,
      "Content-Disposition": `attachment; filename="Beleg"; filename*=UTF-8''${filename}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
