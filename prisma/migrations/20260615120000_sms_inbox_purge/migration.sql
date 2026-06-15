-- Purge-after-use: clear raw_message once a row is approved or discarded, so
-- the full SMS text is retained only while it is awaiting review. Requires the
-- column to be nullable.
ALTER TABLE "sms_inbox" ALTER COLUMN "raw_message" DROP NOT NULL;
