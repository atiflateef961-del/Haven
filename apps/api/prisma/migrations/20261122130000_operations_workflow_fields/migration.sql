CREATE TYPE "ComplaintCategory" AS ENUM ('ROOM', 'MESS_FOOD', 'CLEANLINESS', 'STAFF_BEHAVIOR', 'INTERNET', 'WATER', 'OTHER');
CREATE TYPE "PriorityLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
CREATE TYPE "MaintenanceCategory" AS ENUM ('ELECTRICAL', 'PLUMBING', 'FURNITURE', 'INTERNET', 'CLEANING', 'OTHER');

ALTER TABLE "Complaint" ALTER COLUMN "studentId" DROP NOT NULL;
ALTER TABLE "Complaint"
  ADD COLUMN "hostelId" UUID,
  ADD COLUMN "roomId" UUID,
  ADD COLUMN "category" "ComplaintCategory" NOT NULL DEFAULT 'OTHER',
  ADD COLUMN "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
  ADD COLUMN "reportedBy" VARCHAR(180),
  ADD COLUMN "reportedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_hostelId_fkey" FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MaintenanceRequest"
  ADD COLUMN "roomId" UUID,
  ADD COLUMN "category" "MaintenanceCategory" NOT NULL DEFAULT 'OTHER',
  ADD COLUMN "location" VARCHAR(220),
  ADD COLUMN "reportedBy" VARCHAR(180),
  ADD COLUMN "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
  ADD COLUMN "scheduledAt" TIMESTAMPTZ(6),
  ADD COLUMN "completedAt" TIMESTAMPTZ(6),
  ADD COLUMN "cost" DECIMAL(12,2);
ALTER TABLE "MaintenanceRequest" ADD CONSTRAINT "MaintenanceRequest_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "MessSchedule" ADD COLUMN "dayOfWeek" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "MessSchedule" ADD COLUMN "notes" VARCHAR(1000);
UPDATE "MessSchedule" SET "dayOfWeek" = EXTRACT(ISODOW FROM "startsAt")::INTEGER;
CREATE UNIQUE INDEX "MessSchedule_hostelId_dayOfWeek_mealType_key" ON "MessSchedule"("hostelId", "dayOfWeek", "mealType");
