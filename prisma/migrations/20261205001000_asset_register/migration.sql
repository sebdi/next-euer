CREATE TABLE "assets" (
    "id" UUID NOT NULL,
    "businessId" UUID NOT NULL,
    "inventoryNumber" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "acquiredOn" DATE NOT NULL,
    "costCents" BIGINT NOT NULL CHECK ("costCents" > 0),
    "usefulLifeYears" INTEGER NOT NULL CHECK ("usefulLifeYears" BETWEEN 1 AND 100),

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "assets_businessId_fkey" FOREIGN KEY ("businessId")
        REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "assets_businessId_inventoryNumber_key" ON "assets"("businessId", "inventoryNumber");
