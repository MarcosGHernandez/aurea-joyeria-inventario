import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/app/actions/inventory";
import DashboardOverview from "@/components/dashboard-overview";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const supabase = await createClient();

  // 1. Obtener la fecha de inicio del día de hoy en hora local (CDMX) convertida a ISO
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTodayISO = startOfToday.toISOString();

  // 2. Realizar consultas en paralelo a la base de datos junto con el perfil
  const [
    profile,
    productsRes,
    todaySalesRes,
    recentLedgerRes,
    lowStockRes,
  ] = await Promise.all([
    getCurrentProfile(),
    // Todos los productos para valor total e inventario
    supabase.from("products").select("price, stock_actual"),
    // Ventas de hoy para estadísticas
    supabase
      .from("inventory_ledger")
      .select("cantidad, products(price)")
      .eq("tipo_movimiento", "venta")
      .gte("fecha_timestamp", startOfTodayISO),
    // 5 movimientos más recientes para la bitácora
    supabase
      .from("inventory_ledger")
      .select(`
        id,
        tipo_movimiento,
        cantidad,
        fecha_timestamp,
        products(name),
        users(name)
      `)
      .order("fecha_timestamp", { ascending: false })
      .limit(5),
    // Productos con stock bajo (3 o menos)
    supabase
      .from("products")
      .select("id, sku, name, stock_actual")
      .lte("stock_actual", 3)
      .order("stock_actual", { ascending: true })
      .limit(5),
  ]);

  if (!profile) {
    redirect("/login");
  }

  const productsData = productsRes.data || [];
  const todaySalesData = todaySalesRes.data || [];
  const recentLedger = recentLedgerRes.data || [];
  const lowStockProducts = lowStockRes.data || [];

  // 3. Procesar estadísticas
  const totalValue = productsData.reduce(
    (sum, item) => sum + (item.price || 0) * (item.stock_actual || 0),
    0
  );

  const totalPieces = productsData.reduce(
    (sum, item) => sum + (item.stock_actual || 0),
    0
  );

  const salesToday = todaySalesData.reduce((sum, item: any) => {
    const unitPrice = item.products?.price || 0;
    return sum + unitPrice * item.cantidad;
  }, 0);

  const salesCountToday = todaySalesData.length;

  // Contar el stock bajo total (no solo el limit 5)
  // Como ya tenemos productsData con todos los productos, podemos filtrarlo aquí rápido para evitar otra consulta
  const lowStockCount = productsData.filter((p) => p.stock_actual <= 3).length;

  const stats = {
    totalValue,
    totalPieces,
    salesToday,
    salesCountToday,
    lowStockCount,
  };

  return (
    <DashboardOverview
      stats={stats}
      recentLedger={recentLedger}
      lowStockProducts={lowStockProducts}
      userRole={profile.role}
      userName={profile.name}
    />
  );
}
