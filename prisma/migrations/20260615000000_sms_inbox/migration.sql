-- SMS review queue (v1). Purely additive: nothing here is read by existing
-- tables or routes. Raw SMS land here as drafts and only become real
-- transactions once the user approves them, so the ledger is never touched
-- by unconfirmed data.

-- CreateTable
CREATE TABLE "sms_inbox" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "raw_message" TEXT NOT NULL,
    "sender" TEXT,
    "received_at" TIMESTAMP(3),
    -- Parsed draft — all nullable, we store whatever the heuristic parser found
    "account" TEXT,
    "amount" DECIMAL(12,2),
    "merchant" TEXT,
    "type" TEXT,
    "transaction_date" TIMESTAMP(3),
    "category_id" UUID,
    "confidence" TEXT NOT NULL DEFAULT 'low',
    "missing_fields" TEXT[] NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "dedup_hash" TEXT,
    "transaction_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sms_inbox_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "sms_inbox_user_id_status_idx" ON "sms_inbox"("user_id", "status");
CREATE INDEX "sms_inbox_user_id_dedup_hash_idx" ON "sms_inbox"("user_id", "dedup_hash");

ALTER TABLE "sms_inbox" ADD CONSTRAINT "sms_inbox_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "sms_inbox" ADD CONSTRAINT "sms_inbox_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "sms_inbox" ADD CONSTRAINT "sms_inbox_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Match the security posture of every other table. All access goes through the
-- service-role client (which bypasses RLS), so no client policies are needed —
-- this denies direct anon/authenticated SDK access by default.
ALTER TABLE "sms_inbox" ENABLE ROW LEVEL SECURITY;
