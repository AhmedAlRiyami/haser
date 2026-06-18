-- OMR (and other Gulf currencies) use 3 decimal places (1000 baisa), but the
-- money columns were DECIMAL(12,2), so amounts like 5.915 were rounded to 5.92
-- on save. Widen to 3 decimals. Lossless for existing values.
ALTER TABLE "transactions" ALTER COLUMN "amount" TYPE DECIMAL(12,3);
ALTER TABLE "sms_inbox" ALTER COLUMN "amount" TYPE DECIMAL(12,3);
ALTER TABLE "budgets" ALTER COLUMN "amount" TYPE DECIMAL(12,3);
ALTER TABLE "installments" ALTER COLUMN "total_amount" TYPE DECIMAL(12,3);
ALTER TABLE "installments" ALTER COLUMN "already_paid" TYPE DECIMAL(12,3);
