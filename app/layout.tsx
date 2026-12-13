import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono, Fraunces, Cairo } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { SkinProvider } from "@/components/theme/skin-provider";
import { SKIN_COOKIE, isSkin, resolveSkin, skinSurface } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

// Referenced only by the `classic` skin's --display-family. `preload: false`
// matters here: next/font preloads every declared face by default, whether or
// not anything on the page renders a glyph in it, so without this the serif
// was costing every visitor a download for a design they are not using. With
// it the face is still declared and simply fetched on demand.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  preload: false,
});

// Same reasoning: only html[lang="ar"] ever renders in it.
const cairo = Cairo({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  // The product is named حصر in Arabic, so the tab title and the description
  // follow the locale rather than being pinned to the Latin spelling.
  const t = await getTranslations("common");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

// Dynamic so the browser chrome matches whichever skin is actually active.
// A static themeColor would pin every skin to one palette's background.
export async function generateViewport(): Promise<Viewport> {
  const cookieStore = await cookies();
  const { light, dark } = skinSurface(
    resolveSkin(cookieStore.get(SKIN_COOKIE)?.value),
  );
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: light },
      { media: "(prefers-color-scheme: dark)", color: dark },
    ],
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, messages, cookieStore] = await Promise.all([
    getLocale(),
    getMessages(),
    cookies(),
  ]);

  const isRTL = locale === "ar";
  // Resolved on the server so the first paint already carries the right
  // palette. Without this the page would flash the default skin.
  const skinCookie = cookieStore.get(SKIN_COOKIE)?.value;
  const skin = resolveSkin(skinCookie);
  // A cookie holding an unknown value counts as absent: it tells us nothing
  // authoritative, so localStorage should still get its chance to restore.
  const hadSkinCookie = isSkin(skinCookie);

  return (
    <html
      lang={locale}
      dir={isRTL ? "rtl" : "ltr"}
      data-skin={skin}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${cairo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <SkinProvider initialSkin={skin} hadCookie={hadSkinCookie}>
              {children}
              <Toaster position={isRTL ? "bottom-left" : "bottom-right"} />
            </SkinProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
