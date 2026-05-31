import { z } from "zod";

export const transactionIntakeSchema = z.object({
  account: z.string().min(1),
  amount: z.number().positive(),
  date: z.string().regex(
    /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/,
    "Expected YYYY-MM-DD or YYYY-MM-DD HH:MM:SS"
  ),
  merchant: z.string().min(1),
  type: z.enum(["debit", "credit"]),
  available_balance: z.number().optional(),
});

export type TransactionIntake = z.infer<typeof transactionIntakeSchema>;
