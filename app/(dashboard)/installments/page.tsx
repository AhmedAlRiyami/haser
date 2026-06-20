"use client";

import { InstallmentsSection } from "@/components/installments/installments-section";

export default function InstallmentsPage() {
  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Installments</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track loans, financing, and payment plans. Transactions in a linked category count toward progress automatically.
        </p>
      </div>
      <InstallmentsSection />
    </div>
  );
}
