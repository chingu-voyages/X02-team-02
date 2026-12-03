-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "edited_at" TIMESTAMP(3),
ADD COLUMN     "edited_by_id" UUID;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_edited_by_id_fkey" FOREIGN KEY ("edited_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
