import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/app/actions/inventory";
import SettingsClient from "@/components/settings-client";
import { redirect } from "next/navigation";

export default async function SettingsPage() {
  const supabase = await createClient();

  // Consultar perfil, categorías y materiales en paralelo
  const [profile, categoriesRes, materialsRes] = await Promise.all([
    getCurrentProfile(),
    supabase.from("categories").select("*").order("name", { ascending: true }),
    supabase.from("materials").select("*").order("name", { ascending: true }),
  ]);

  // Redirigir si no es dueño (doble seguridad)
  if (!profile || profile.role !== "owner") {
    redirect("/dashboard/pos");
  }

  const categories = categoriesRes.data || [];
  const materials = materialsRes.data || [];

  return <SettingsClient categories={categories} materials={materials} />;
}
