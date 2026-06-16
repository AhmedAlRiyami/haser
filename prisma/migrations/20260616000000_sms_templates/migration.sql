-- SMS templates (v2). Per-sender, per-format parsing rules learned when the
-- user approves a reviewed message. Multiple rows per sender are expected — one
-- per distinct message format — deduped by `signature` (a hash of the pattern).
-- Stores only the bank's boilerplate structure, never user values.

CREATE TABLE "sms_templates" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "sender" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "pattern" TEXT NOT NULL,
    "default_type" TEXT,
    "use_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "sms_templates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sms_templates_user_sender_signature_key" ON "sms_templates"("user_id", "sender", "signature");
CREATE INDEX "sms_templates_user_sender_idx" ON "sms_templates"("user_id", "sender");

ALTER TABLE "sms_templates" ADD CONSTRAINT "sms_templates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Same posture as every other table: RLS on, all access via the service-role client.
ALTER TABLE "sms_templates" ENABLE ROW LEVEL SECURITY;
