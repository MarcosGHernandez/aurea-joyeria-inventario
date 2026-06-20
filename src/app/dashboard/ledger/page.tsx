import { createClient } from "@/lib/supabase/server";

export default async function LedgerPage() {
  const supabase = await createClient();

  // Consultar historial
  const { data: entries } = await supabase
    .from("inventory_ledger")
    .select(`
      id,
      tipo_movimiento,
      cantidad,
      fecha_timestamp,
      notas,
      products(sku, name),
      users(name)
    `)
    .order("fecha_timestamp", { ascending: false });

  const ledgerEntries = entries || [];

  // Formateador de fechas nativo
  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString("es-MX", {
        timeZone: "America/Mexico_City",
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const getMovementBadge = (type: string, qty: number) => {
    switch (type) {
      case "ingreso":
        return (
          <span className="inline-flex items-center rounded-sm bg-stone-100 border border-stone-200 px-2 py-0.5 text-[10px] uppercase font-sans font-medium text-neutral-800 dark:bg-neutral-800 dark:border-neutral-800 dark:text-neutral-200">
            Ingreso
          </span>
        );
      case "venta":
        return (
          <span className="inline-flex items-center rounded-sm bg-yellow-950/20 border border-yellow-700/20 px-2 py-0.5 text-[10px] uppercase font-sans font-medium text-yellow-700">
            Venta
          </span>
        );
      case "ajuste":
        return (
          <span className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] uppercase font-sans font-medium border ${
            qty > 0 
              ? "bg-stone-100 border-stone-200 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200" 
              : "bg-red-950/20 border-red-900/20 text-red-500"
          }`}>
            Ajuste ({qty > 0 ? "+" : ""}{qty})
          </span>
        );
      default:
        return <span className="font-sans text-[10px] uppercase">{type}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera Informativa */}
      <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm">
        <h3 className="font-serif text-lg font-medium text-neutral-800 dark:text-neutral-100 mb-1">
          Historial Completo de Movimientos (Seguro e Inmutable)
        </h3>
        <p className="font-sans text-xs text-neutral-400 uppercase tracking-wider">
          Bitácora oficial de entradas, salidas y ventas. No se pueden modificar ni eliminar los registros para seguridad del negocio.
        </p>
      </div>

      {/* Tabla del Ledger */}
      <div className="border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 rounded-sm overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-stone-50/50 dark:bg-neutral-900/50 font-sans text-[10px] uppercase tracking-widest text-neutral-400 font-semibold">
                <th className="px-6 py-4">Fecha / Hora (CDMX)</th>
                <th className="px-6 py-4">Registrado por</th>
                <th className="px-6 py-4">Joya / Código</th>
                <th className="px-6 py-4">Tipo Movimiento</th>
                <th className="px-6 py-4 text-right">Cantidad</th>
                <th className="px-6 py-4">Detalles / Comentarios</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 font-sans text-xs text-neutral-700 dark:text-neutral-300">
              {ledgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-400">
                    Aún no hay movimientos registrados.
                  </td>
                </tr>
              ) : (
                ledgerEntries.map((entry: any) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-stone-50/50 dark:hover:bg-neutral-800/10"
                  >
                    <td className="px-6 py-4 font-mono text-neutral-500 whitespace-nowrap">
                      {formatDate(entry.fecha_timestamp)}
                    </td>
                    <td className="px-6 py-4 font-semibold text-neutral-900 dark:text-white">
                      {entry.users?.name || "Desconocido"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-serif text-sm font-medium text-neutral-900 dark:text-white">
                          {entry.products?.name || "Pieza eliminada"}
                        </span>
                        <span className="font-mono text-[9px] text-neutral-400 tracking-wider">
                          Código: {entry.products?.sku || "N/A"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getMovementBadge(entry.tipo_movimiento, entry.cantidad)}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-bold text-neutral-900 dark:text-white">
                      {entry.tipo_movimiento === "venta" ? "-" : entry.tipo_movimiento === "ingreso" ? "+" : ""}
                      {Math.abs(entry.cantidad)}
                    </td>
                    <td className="px-6 py-4 text-neutral-500 max-w-xs truncate" title={entry.notes}>
                      {entry.notas || <span className="italic text-neutral-400 dark:text-neutral-600">Sin detalles</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
