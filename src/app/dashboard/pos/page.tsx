import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/app/actions/inventory";
import POSClient from "@/components/pos-client";
import { redirect } from "next/navigation";

export default async function POSPage() {
  const supabase = await createClient();

  // Cargar perfil, categorías y productos en paralelo para optimizar la velocidad
  const [profile, categoriesRes, productsRes] = await Promise.all([
    getCurrentProfile(),
    supabase.from("categories").select("*").order("name", { ascending: true }),
    supabase
      .from("products")
      .select(`
        *,
        categories(name),
        materials(name, purity)
      `)
      .order("name", { ascending: true }),
  ]);

  if (!profile) {
    redirect("/login");
  }

  const categories = categoriesRes.data || [];
  const products = productsRes.data || [];

  return (
    <POSClient
      initialProducts={products as any}
      categories={categories}
      userRole={profile.role}
    />
  );
}
