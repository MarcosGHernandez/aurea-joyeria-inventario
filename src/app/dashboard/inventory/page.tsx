import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/app/actions/inventory";
import InventoryClient from "@/components/inventory-client";

export default async function InventoryPage() {
  const supabase = await createClient();

  // Consultar perfil, categorías, materiales y productos en paralelo
  const [profile, categoriesRes, materialsRes, productsRes] = await Promise.all([
    getCurrentProfile(),
    supabase.from("categories").select("*").order("name", { ascending: true }),
    supabase.from("materials").select("*").order("name", { ascending: true }),
    supabase
      .from("products")
      .select(`
        *,
        categories(id, name),
        materials(id, name, purity)
      `)
      .order("created_at", { ascending: false }),
  ]);

  const categories = categoriesRes.data || [];
  const materials = materialsRes.data || [];
  const products = productsRes.data || [];

  return (
    <InventoryClient
      products={products as any}
      categories={categories}
      materials={materials}
      userRole={profile?.role || null}
    />
  );
}
