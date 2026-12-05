CREATE TABLE "receipts" (
    "id" UUID NOT NULL,
    "transactionId" UUID NOT NULL,
    "filename" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "content" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "receipts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "receipts_transactionId_idx" ON "receipts"("transactionId");

ALTER TABLE "receipts" ADD CONSTRAINT "receipts_transactionId_fkey"
    FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
