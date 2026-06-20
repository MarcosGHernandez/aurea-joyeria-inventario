"use client";

import Link from "next/link";
import { Gem, ArrowUpRight, History, AlertTriangle, ArrowRight, DollarSign, Package, ShoppingCart } from "lucide-react";

interface DashboardOverviewProps {
  stats: {
    totalValue: number;
    totalPieces: number;
    salesToday: number;
    salesCountToday: number;
    lowStockCount: number;
  };
  recentLedger: any[];
  lowStockProducts: any[];
  userRole: "owner" | "seller";
  userName: string;
}

export default function DashboardOverview({
  stats,
  recentLedger,
  lowStockProducts,
  userRole,
  userName,
}: DashboardOverviewProps) {
  const isOwner = userRole === "owner";

  // Formateador de fechas nativo
  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
      }) + " - " + date.toLocaleDateString("es-MX", {
        month: "short",
        day: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-8">
      {/* Mensaje de Bienvenida */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-neutral-900 dark:text-white">
            ¡Hola, {userName}! Qué gusto tenerle de vuelta.
          </h1>
          <p className="font-sans text-xs text-neutral-400 uppercase tracking-wider mt-1">
            Aquí tiene el resumen de sus joyas y ventas de hoy
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-neutral-400 uppercase tracking-widest bg-white border border-neutral-200 px-3 py-1.5 dark:bg-neutral-900 dark:border-neutral-800 rounded-sm">
          Sistema: <span className="text-emerald-500 font-semibold">Listo</span>
        </div>
      </div>

      {/* Grid de Estadísticas */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Valor del Inventario (Solo Propietario) */}
        {isOwner ? (
          <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm shadow-sm relative overflow-hidden group">
            <div className="flex justify-between items-start">
              <div>
                <span className="block font-sans text-[9px] uppercase tracking-widest text-neutral-400 font-semibold">
                  Valor de mis Joyas
                </span>
                <span className="block font-mono text-xl font-bold text-neutral-900 dark:text-white mt-2">
                  ${stats.totalValue.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                </span>
                <span className="block font-sans text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">
                  Valor total de las joyas guardadas
                </span>
              </div>
              <div className="p-2 bg-stone-50 dark:bg-neutral-950 rounded-sm border border-neutral-100 dark:border-neutral-800">
                <DollarSign className="h-4 w-4 text-yellow-700" />
              </div>
            </div>
            <div className="absolute bottom-0 left-0 w-full h-[2px] bg-yellow-700/30 scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
          </div>
        ) : (
          <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm shadow-sm relative overflow-hidden group">
            <div className="flex justify-between items-start">
              <div>
                <span className="block font-sans text-[9px] uppercase tracking-widest text-neutral-400 font-semibold">
                  Ventas de Hoy
                </span>
                <span className="block font-mono text-xl font-bold text-neutral-900 dark:text-white mt-2">
                  ${stats.salesToday.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                </span>
                <span className="block font-sans text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">
                  Total de dinero ingresado hoy
                </span>
              </div>
              <div className="p-2 bg-stone-50 dark:bg-neutral-950 rounded-sm border border-neutral-100 dark:border-neutral-800">
                <DollarSign className="h-4 w-4 text-yellow-700" />
              </div>
            </div>
            <div className="absolute bottom-0 left-0 w-full h-[2px] bg-yellow-700/30 scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
          </div>
        )}

        {/* Card 2: Total Piezas */}
        <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm shadow-sm relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <div>
              <span className="block font-sans text-[9px] uppercase tracking-widest text-neutral-400 font-semibold">
                Total de Joyas
              </span>
              <span className="block font-mono text-xl font-bold text-neutral-900 dark:text-white mt-2">
                {stats.totalPieces}
              </span>
              <span className="block font-sans text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">
                Joyas físicas disponibles
              </span>
            </div>
            <div className="p-2 bg-stone-50 dark:bg-neutral-950 rounded-sm border border-neutral-100 dark:border-neutral-800">
              <Package className="h-4 w-4 text-neutral-500" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 w-full h-[2px] bg-stone-300 scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
        </div>

        {/* Card 3: Transacciones de Venta Hoy */}
        <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm shadow-sm relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <div>
              <span className="block font-sans text-[9px] uppercase tracking-widest text-neutral-400 font-semibold">
                Ventas del Día
              </span>
              <span className="block font-mono text-xl font-bold text-neutral-900 dark:text-white mt-2">
                {stats.salesCountToday}
              </span>
              <span className="block font-sans text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">
                Número de ventas cobradas hoy
              </span>
            </div>
            <div className="p-2 bg-stone-50 dark:bg-neutral-950 rounded-sm border border-neutral-100 dark:border-neutral-800">
              <ShoppingCart className="h-4 w-4 text-neutral-500" />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 w-full h-[2px] bg-stone-300 scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
        </div>

        {/* Card 4: Alertas Stock Bajo */}
        <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm shadow-sm relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <div>
              <span className="block font-sans text-[9px] uppercase tracking-widest text-neutral-400 font-semibold">
                Joyas por Agotarse
              </span>
              <span className={`block font-mono text-xl font-bold mt-2 ${
                stats.lowStockCount > 0 ? "text-red-500" : "text-neutral-900 dark:text-white"
              }`}>
                {stats.lowStockCount}
              </span>
              <span className="block font-sans text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">
                Joyas con 3 piezas o menos en inventario
              </span>
            </div>
            <div className="p-2 bg-stone-50 dark:bg-neutral-950 rounded-sm border border-neutral-100 dark:border-neutral-800">
              <AlertTriangle className={`h-4 w-4 ${stats.lowStockCount > 0 ? "text-red-500" : "text-neutral-400"}`} />
            </div>
          </div>
          <div className="absolute bottom-0 left-0 w-full h-[2px] bg-red-500/30 scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
        </div>
      </div>

      {/* Grid de Tablas e Historiales */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Historial Reciente */}
        <div className="lg:col-span-7 border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 rounded-sm shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-neutral-400" />
              <h3 className="font-serif text-sm font-semibold text-neutral-950 dark:text-white uppercase tracking-wider">
                Últimos Movimientos del Historial
              </h3>
            </div>
            <Link
              href="/dashboard/ledger"
              className="flex items-center gap-1 font-sans text-[10px] uppercase tracking-widest text-neutral-400 hover:text-yellow-750 transition-colors"
            >
              <span>Ver Todo</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-neutral-100 dark:divide-neutral-800 font-sans text-xs">
            {recentLedger.length === 0 ? (
              <div className="p-6 text-center text-neutral-400">
                No hay actividad registrada recientemente.
              </div>
            ) : (
              recentLedger.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between px-6 py-4 hover:bg-stone-50/50 dark:hover:bg-neutral-800/10 transition-colors"
                >
                  <div className="space-y-1">
                    <span className="block font-serif text-xs font-semibold text-neutral-900 dark:text-white">
                      {entry.products?.name || "Pieza eliminada"}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-[9px] text-neutral-400 dark:text-neutral-500 uppercase">
                      <span>{entry.users?.name || "Desconocido"}</span>
                      <span>•</span>
                      <span>{formatDate(entry.fecha_timestamp)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block font-sans text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-sm font-semibold ${
                      entry.tipo_movimiento === "venta"
                        ? "bg-yellow-950/20 text-yellow-700 border border-yellow-900/10"
                        : entry.tipo_movimiento === "ingreso"
                        ? "bg-stone-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
                        : "bg-neutral-200 text-neutral-600 dark:bg-neutral-800"
                    }`}>
                      {entry.tipo_movimiento === "venta" ? "-" : entry.tipo_movimiento === "ingreso" ? "+" : ""}
                      {Math.abs(entry.cantidad)} {entry.tipo_movimiento}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Alertas de Stock Crítico */}
        <div className="lg:col-span-5 border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 rounded-sm shadow-sm overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 bg-red-950/5 dark:bg-red-950/10">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <h3 className="font-serif text-sm font-semibold text-red-550 dark:text-red-400 uppercase tracking-wider">
                Joyas por Agotarse
              </h3>
            </div>
            <Link
              href="/dashboard/inventory"
              className="flex items-center gap-1 font-sans text-[10px] uppercase tracking-widest text-neutral-400 hover:text-neutral-600 dark:hover:text-white transition-colors"
            >
              <span>Ver Catálogo</span>
            </Link>
          </div>

          <div className="flex-1 divide-y divide-neutral-100 dark:divide-neutral-800 font-sans text-xs">
            {lowStockProducts.length === 0 ? (
              <div className="p-6 text-center text-neutral-400">
                Todas las joyas tienen suficiente cantidad disponible.
              </div>
            ) : (
              lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-6 py-4 hover:bg-stone-50/50 dark:hover:bg-neutral-800/10 transition-colors"
                >
                  <div className="space-y-1">
                    <span className="block font-serif text-xs font-semibold text-neutral-900 dark:text-white">
                      {p.name}
                    </span>
                    <span className="block font-mono text-[9px] text-neutral-400 dark:text-neutral-500 uppercase">
                      Código: {p.sku}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className={`inline-block font-mono text-xs font-bold px-2 py-0.5 rounded-sm ${
                      p.stock_actual === 0 
                        ? "bg-red-950/20 text-red-500 border border-red-900/10" 
                        : "bg-yellow-950/25 text-yellow-600 border border-yellow-900/10"
                    }`}>
                      {p.stock_actual} Uds
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
