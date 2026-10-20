import { createServerSupabaseClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();

  // getClaims() verifies the JWT locally against the cached JWKS. getUser(),
  // which this replaced, called the Supabase auth server, so rendering this
  // layout cost a second network round trip on top of the one the middleware
  // already paid. The middleware guards these paths too; this stays as a
  // second gate so the group is still safe if the matcher is ever narrowed.
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pb-20 md:pb-0">{children}</main>
    </div>
  );
}
