-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "importFingerprint" TEXT,
ADD COLUMN     "importId" TEXT;

-- CreateTable
CREATE TABLE "StatementImport" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'review',
    "fileName" TEXT,
    "fileHash" TEXT,
    "blobUrl" TEXT,
    "defaultUserId" TEXT,
    "defaultShared" BOOLEAN NOT NULL DEFAULT false,
    "warningText" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "committedAt" TIMESTAMP(3),

    CONSTRAINT "StatementImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportedTransaction" (
    "id" TEXT NOT NULL,
    "importId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "description" TEXT NOT NULL,
    "merchant" TEXT,
    "accountLast4" TEXT,
    "category" TEXT NOT NULL,
    "categorySource" TEXT,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    "isShared" BOOLEAN NOT NULL DEFAULT false,
    "included" BOOLEAN NOT NULL DEFAULT true,
    "skipReason" TEXT,
    "duplicateKind" TEXT NOT NULL DEFAULT 'none',
    "duplicateOfExpenseId" TEXT,
    "fingerprint" TEXT NOT NULL,
    "rawJson" TEXT,
    "createdExpenseId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImportedTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CategoryRule" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "pattern" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "userId" TEXT,
    "isShared" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CategoryRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportApiToken" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "tokenPrefix" TEXT NOT NULL,
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportApiToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StatementImport_householdId_idx" ON "StatementImport"("householdId");

-- CreateIndex
CREATE INDEX "StatementImport_status_idx" ON "StatementImport"("status");

-- CreateIndex
CREATE INDEX "StatementImport_fileHash_idx" ON "StatementImport"("fileHash");

-- CreateIndex
CREATE INDEX "ImportedTransaction_importId_idx" ON "ImportedTransaction"("importId");

-- CreateIndex
CREATE INDEX "ImportedTransaction_fingerprint_idx" ON "ImportedTransaction"("fingerprint");

-- CreateIndex
CREATE INDEX "CategoryRule_householdId_idx" ON "CategoryRule"("householdId");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryRule_householdId_pattern_key" ON "CategoryRule"("householdId", "pattern");

-- CreateIndex
CREATE UNIQUE INDEX "ImportApiToken_tokenHash_key" ON "ImportApiToken"("tokenHash");

-- CreateIndex
CREATE INDEX "ImportApiToken_householdId_idx" ON "ImportApiToken"("householdId");

-- CreateIndex
CREATE INDEX "Expense_importId_idx" ON "Expense"("importId");

-- CreateIndex
CREATE UNIQUE INDEX "Expense_importFingerprint_key" ON "Expense"("importFingerprint");

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_importId_fkey" FOREIGN KEY ("importId") REFERENCES "StatementImport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatementImport" ADD CONSTRAINT "StatementImport_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportedTransaction" ADD CONSTRAINT "ImportedTransaction_importId_fkey" FOREIGN KEY ("importId") REFERENCES "StatementImport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CategoryRule" ADD CONSTRAINT "CategoryRule_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportApiToken" ADD CONSTRAINT "ImportApiToken_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

