-- AlterTable
ALTER TABLE "model_pricing" ADD COLUMN     "credit_subsidized" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "limitations" VARCHAR(500),
ADD COLUMN     "quota_note" VARCHAR(500);

-- CreateTable
CREATE TABLE "model_preferences" (
    "id" TEXT NOT NULL,
    "org_id" TEXT NOT NULL,
    "project_id" TEXT,
    "provider" "ProviderType" NOT NULL,
    "model" TEXT NOT NULL,
    "pricing_status_at_selection" VARCHAR(20) NOT NULL,
    "selected_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "model_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "model_preferences_org_id_idx" ON "model_preferences"("org_id");

-- CreateIndex
CREATE INDEX "model_preferences_project_id_idx" ON "model_preferences"("project_id");

-- AddForeignKey
ALTER TABLE "model_preferences" ADD CONSTRAINT "model_preferences_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_preferences" ADD CONSTRAINT "model_preferences_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Partial unique indexes (Postgres treats NULL as distinct in a plain unique index, so a regular
-- @@unique([orgId, projectId]) would NOT stop an org from accumulating multiple org-level
-- (project_id IS NULL) preferences). One org-level default per org, one override per project.
CREATE UNIQUE INDEX "model_preferences_org_level_unique" ON "model_preferences"("org_id") WHERE "project_id" IS NULL;
CREATE UNIQUE INDEX "model_preferences_project_level_unique" ON "model_preferences"("org_id", "project_id") WHERE "project_id" IS NOT NULL;
