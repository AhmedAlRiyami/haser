import { randomBytes } from "crypto";

export function generateApiKey(): string {
  return "hsr_" + randomBytes(32).toString("hex");
}
