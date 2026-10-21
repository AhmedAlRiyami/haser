"use client";

import { useTranslations } from "next-intl";
import { InstallmentsSection } from "@/components/installments/installments-section";

export default function InstallmentsPage() {
  const t = useTranslations("installments");
  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl text-foreground">{t("pageTitle")}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t("pageSubtitle")}
        </p>
      </div>
      <InstallmentsSection />
    </div>
  );
}
