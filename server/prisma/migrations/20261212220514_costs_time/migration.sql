-- CreateEnum
CREATE TYPE "CostType" AS ENUM ('ESTIMATE', 'COMMITMENT', 'PAYMENT');

-- CreateEnum
CREATE TYPE "CostCategory" AS ENUM ('MATERIAL', 'LABOR', 'PERMIT', 'DELIVERY', 'OTHER');

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "vatPercent" INTEGER NOT NULL DEFAULT 27;

-- CreateTable
CREATE TABLE "CostEntry" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "type" "CostType" NOT NULL,
    "category" "CostCategory" NOT NULL,
    "name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "taskId" UUID,
    "contractorId" UUID,
    "vendor" TEXT,
    "note" TEXT,
    "commitmentId" UUID,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "CostEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimeEntry" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "hours" DECIMAL(7,2) NOT NULL,
    "note" TEXT,

    CONSTRAINT "TimeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CostEntry_projectId_date_idx" ON "CostEntry"("projectId", "date");

-- CreateIndex
CREATE INDEX "CostEntry_taskId_idx" ON "CostEntry"("taskId");

-- CreateIndex
CREATE INDEX "CostEntry_commitmentId_idx" ON "CostEntry"("commitmentId");

-- CreateIndex
CREATE INDEX "TimeEntry_taskId_idx" ON "TimeEntry"("taskId");

-- AddForeignKey
ALTER TABLE "CostEntry" ADD CONSTRAINT "CostEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostEntry" ADD CONSTRAINT "CostEntry_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostEntry" ADD CONSTRAINT "CostEntry_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CostEntry" ADD CONSTRAINT "CostEntry_commitmentId_fkey" FOREIGN KEY ("commitmentId") REFERENCES "CostEntry"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeEntry" ADD CONSTRAINT "TimeEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Only payments settle commitments (ADR-0003).
ALTER TABLE "CostEntry" ADD CONSTRAINT "CostEntry_commitment_link" CHECK ("commitmentId" IS NULL OR "type" = 'PAYMENT');
ALTER TABLE "CostEntry" ADD CONSTRAINT "CostEntry_amount_positive" CHECK ("amount" > 0);
