import { z } from "zod";

export const transactionIntakeSchema = z.object({
  account: z.string().min(1),
  amount: z.number().positive(),
  date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/,
      "Expected YYYY-MM-DD or YYYY-MM-DD HH:MM:SS",
    )
    .nullable()
    .optional(),
  merchant: z.string().min(1),
  type: z.enum(["debit", "credit"]),
});

export type TransactionIntake = z.infer<typeof transactionIntakeSchema>;
