ALTER TYPE "NodeType" ADD VALUE 'SCHEDULE_TRIGGER';
CREATE INDEX "Node_type_idx" ON "Node"("type");
