import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SkinSelect } from "@/components/theme/skin-select";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      {/* The old ambient blur blob has been dropped. Atmosphere is now a skin
          decision, carried by --page-wash on the body, so the flat skins stay
          flat instead of getting a glow they were not designed for. */}
      <div className="absolute end-4 top-4 z-10 flex items-center gap-2">
        <SkinSelect className="hidden sm:inline-flex" />
        <ThemeToggle />
      </div>
      <div className="relative flex w-full items-center justify-center">
        {children}
      </div>
    </div>
  );
}
