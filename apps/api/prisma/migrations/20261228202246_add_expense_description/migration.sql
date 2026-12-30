-- AlterTable
ALTER TABLE "expenses" ADD COLUMN "description" VARCHAR(500) NOT NULL;

-- AddConstraint
ALTER TABLE "expenses"
ADD CONSTRAINT "expenses_description_length_check"
CHECK (char_length(btrim("description")) >= 1);