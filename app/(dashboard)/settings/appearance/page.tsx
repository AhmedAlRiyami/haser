import { getTranslations } from "next-intl/server";
import { AppearanceControls } from "@/components/theme/appearance-controls";

export default async function AppearancePage() {
  const t = await getTranslations("appearance");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl text-foreground">{t("title")}</h1>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          {t("description")}
        </p>
      </header>

      <AppearanceControls />
    </div>
  );
}
