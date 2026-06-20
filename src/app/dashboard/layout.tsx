import { getCurrentProfile } from "@/app/actions/inventory";
import DashboardShell from "@/components/dashboard-shell";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();

  // Si no hay perfil, redirigir a login (doble protección con middleware)
  if (!profile) {
    redirect("/login");
  }

  return <DashboardShell profile={profile}>{children}</DashboardShell>;
}
