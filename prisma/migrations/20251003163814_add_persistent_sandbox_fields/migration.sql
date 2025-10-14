-- AlterTable
ALTER TABLE "public"."Project" ADD COLUMN     "last_sandbox_check" TIMESTAMP(3),
ADD COLUMN     "last_state_hash" TEXT,
ADD COLUMN     "project_state" JSONB,
ADD COLUMN     "sandbox_created_at" TIMESTAMP(3),
ADD COLUMN     "sandbox_status" TEXT NOT NULL DEFAULT 'inactive',
ADD COLUMN     "sandbox_url" TEXT,
ADD COLUMN     "theme_config" JSONB;

-- CreateIndex
CREATE INDEX "Project_lastSandboxId_idx" ON "public"."Project"("last_sandbox_id");

-- CreateIndex
CREATE INDEX "Project_sandboxStatus_idx" ON "public"."Project"("sandbox_status");
