import { SettingsTabs } from "@/components/settings/settings-tabs";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-xl p-4 md:p-8">
      <SettingsTabs />
      {children}
    </div>
  );
}
