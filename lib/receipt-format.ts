export const RECEIPT_LIMIT = 4_000_000;
export const RECEIPT_ACCEPT = ".pdf,.jpg,.jpeg,.png";
export const RECEIPT_SIZE_ERROR = "Der Beleg darf höchstens 4 MB groß sein.";

export async function readReceipt(form?: FormData) {
  if (!form) return { ok: true as const };
  const file = form instanceof FormData ? form.get("receipt") : null;
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, error: "Bitte eine Belegdatei auswählen." };
  }
  if (file.size > RECEIPT_LIMIT) return { ok: false as const, error: RECEIPT_SIZE_ERROR };

  const content = new Uint8Array(await file.arrayBuffer());
  const startsWith = (signature: number[]) =>
    signature.every((byte, index) => byte === content[index]);
  let contentType: string;
  let extension: string;
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) {
    contentType = "application/pdf";
    extension = "pdf";
  } else if (startsWith([0xff, 0xd8, 0xff])) {
    contentType = "image/jpeg";
    extension = "jpg";
  } else if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    contentType = "image/png";
    extension = "png";
  } else {
    return { ok: false as const, error: "Bitte einen Beleg als PDF, JPG oder PNG auswählen." };
  }

  const basename = file.name.split(/[\\/]/).at(-1)?.replace(/\p{C}/gu, "").trim();
  const stem = basename?.replace(/\.[^.]*$/, "").trim() || "Beleg";
  const filename = `${Array.from(stem).slice(0, 175).join("")}.${extension}`;
  return { ok: true as const, receipt: { filename, contentType, content } };
}
