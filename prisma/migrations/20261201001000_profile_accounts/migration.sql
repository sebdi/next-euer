CREATE TABLE "profile_accounts" (
    "githubId" TEXT NOT NULL,
    "accountKey" TEXT NOT NULL,
    "account" TEXT NOT NULL,

    CONSTRAINT "profile_accounts_pkey" PRIMARY KEY ("githubId", "accountKey")
);
