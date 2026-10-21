import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const raw = cookieStore.get("HASER_LANG")?.value;
  // Arabic is the default: English is opt-in via the toggle, not the
  // fallback. An unrecognised cookie value falls back to Arabic too.
  const locale = raw === "en" ? "en" : "ar";
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
