import { describe, expect, it } from "vitest";
import { readReceipt, RECEIPT_LIMIT, RECEIPT_SIZE_ERROR } from "@/lib/receipt-format";

function attachment(contents: BlobPart, name: string, type: string) {
  const form = new FormData();
  form.set("receipt", new File([contents], name, { type }));
  return form;
}

describe("booking receipt uploads", () => {
  it("allows saving a booking without an upload", async () => {
    await expect(readReceipt()).resolves.toEqual({ ok: true });
  });

  it("recognizes PDF, JPEG and PNG from their signatures", async () => {
    const formats = [
      { bytes: "%PDF-1.7", type: "application/pdf", extension: "pdf" },
      { bytes: new Uint8Array([0xff, 0xd8, 0xff]), type: "image/jpeg", extension: "jpg" },
      {
        bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        type: "image/png",
        extension: "png",
      },
    ];
    for (const { bytes, type, extension } of formats) {
      await expect(readReceipt(attachment(bytes, "folder/Rechnung.exe", ""))).resolves.toMatchObject({
        ok: true,
        receipt: { contentType: type, filename: `Rechnung.${extension}` },
      });
    }
  });

  it("rejects empty files, spoofed file types and oversized receipts", async () => {
    await expect(readReceipt(attachment("", "empty.pdf", "application/pdf"))).resolves.toMatchObject({ ok: false });
    await expect(readReceipt(attachment("<html>", "fake.pdf", "application/pdf"))).resolves.toMatchObject({ ok: false });
    await expect(readReceipt(attachment(new Uint8Array(RECEIPT_LIMIT + 1), "large.pdf", "application/pdf"))).resolves.toEqual({
      ok: false,
      error: RECEIPT_SIZE_ERROR,
    });
  });
});
