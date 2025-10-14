-- AlterTable
ALTER TABLE "public"."Fragment" ADD COLUMN     "diff_patches" JSONB,
ADD COLUMN     "project_state" JSONB,
ADD COLUMN     "sandbox_id" TEXT,
ADD COLUMN     "version" TEXT NOT NULL DEFAULT '1.0.0';

-- AlterTable
ALTER TABLE "public"."Project" ADD COLUMN     "current_version" TEXT NOT NULL DEFAULT '1.0.0',
ADD COLUMN     "last_sandbox_id" TEXT,
ADD COLUMN     "total_updates" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "Fragment_project_state_idx" ON "public"."Fragment" USING GIN ("project_state");

-- CreateIndex
CREATE INDEX "Fragment_version_idx" ON "public"."Fragment"("version");

-- CreateIndex
CREATE INDEX "Fragment_sandbox_id_idx" ON "public"."Fragment"("sandbox_id");

-- CreateIndex
CREATE INDEX "Project_userId_updatedAt_idx" ON "public"."Project"("userId", "updatedAt" DESC);
