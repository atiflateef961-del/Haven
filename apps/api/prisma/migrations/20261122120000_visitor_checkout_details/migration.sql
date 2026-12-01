ALTER TABLE "Visitor"
  ADD COLUMN "idProofNumber" VARCHAR(80);

ALTER TABLE "VisitorRequest"
  ADD COLUMN "expectedCheckoutAt" TIMESTAMPTZ(6),
  ADD COLUMN "checkedOutAt" TIMESTAMPTZ(6);

CREATE INDEX "VisitorRequest_status_checkedOutAt_idx"
  ON "VisitorRequest"("status", "checkedOutAt");
