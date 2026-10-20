import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { dbAdmin } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();

  // Local JWT verification rather than a round trip to the auth server; see
  // the note in app/(dashboard)/layout.tsx. The is_admin lookup below still
  // hits the database, which is the check that actually gates this area.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/login");

  const { data } = await dbAdmin
    .from("users")
    .select("is_admin")
    .eq("id", userId)
    .single();
  if (!data?.is_admin) redirect("/dashboard");

  return <AdminShell>{children}</AdminShell>;
}
