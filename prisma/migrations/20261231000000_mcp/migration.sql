-- CreateTable
CREATE TABLE "mcp_grants" (
    "id" UUID NOT NULL,
    "githubId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "readOnly" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "accessHash" TEXT,
    "accessUntil" TIMESTAMP(3),
    "offline" BOOLEAN NOT NULL DEFAULT false,
    "refreshHash" TEXT,
    "clientId" TEXT,
    "redirectUri" TEXT,
    "challenge" TEXT,
    "codeHash" TEXT,

    CONSTRAINT "mcp_grants_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mcp_grants_accessHash_key" ON "mcp_grants"("accessHash");

-- CreateIndex
CREATE UNIQUE INDEX "mcp_grants_refreshHash_key" ON "mcp_grants"("refreshHash");

-- CreateIndex
CREATE UNIQUE INDEX "mcp_grants_codeHash_key" ON "mcp_grants"("codeHash");

-- CreateIndex
CREATE INDEX "mcp_grants_githubId_expiresAt_idx" ON "mcp_grants"("githubId", "expiresAt");
