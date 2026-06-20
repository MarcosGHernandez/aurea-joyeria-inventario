"use client";

import { useState, useTransition } from "react";
import { createProduct, editProduct, createProductVariants } from "@/app/actions/inventory";
import { Plus, Edit3, Search, Filter, X, Loader2, AlertTriangle, Trash2 } from "lucide-react";

interface Category {
  id: string;
  name: string;
}

interface Material {
  id: string;
  name: string;
  purity: string;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  category_id: string;
  material_id: string;
  weight: number;
  price: number;
  size?: string | null;
  stock_actual: number;
  categories: { id: string; name: string } | null;
  materials: { id: string; name: string; purity: string } | null;
}

interface VariantRow {
  sku: string;
  size: string;
  initialStock: number;
}

interface InventoryClientProps {
  products: any[];
  categories: any[];
  materials: any[];
  userRole: "owner" | "seller" | null;
}

export default function InventoryClient({
  products,
  categories,
  materials,
  userRole,
}: InventoryClientProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedMaterial, setSelectedMaterial] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isPending, startTransition] = useTransition();

  // Tab active state for creation modal
  const [creationTab, setCreationTab] = useState<"simple" | "wholesale">("simple");

  // Form states
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [baseSku, setBaseSku] = useState("");
  const [size, setSize] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [materialId, setMaterialId] = useState("");
  const [weight, setWeight] = useState(0);
  const [price, setPrice] = useState(0);
  const [initialStock, setInitialStock] = useState(0);

  // Dynamic variants state (tallas)
  const [variants, setVariants] = useState<VariantRow[]>([{ sku: "", size: "", initialStock: 0 }]);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isOwner = userRole === "owner";

  // Abrir modal para crear
  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setName("");
    setSku("");
    setBaseSku("");
    setSize("");
    setCategoryId(categories[0]?.id || "");
    setMaterialId(materials[0]?.id || "");
    setWeight(0);
    setPrice(0);
    setInitialStock(0);
    setCreationTab("simple");
    setVariants([{ sku: "", size: "", initialStock: 0 }]);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  // Abrir modal para editar
  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setSku(product.sku);
    setSize(product.size || "");
    setCategoryId(product.category_id);
    setMaterialId(product.material_id);
    setWeight(product.weight);
    setPrice(product.price);
    setInitialStock(0); // Excluido en edición
    setCreationTab("simple");
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  // Autocompletar SKUs para variantes a partir de un SKU base
  const handleBaseSkuChange = (val: string) => {
    setBaseSku(val);
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        sku: val ? `${val}-${v.size.toUpperCase().replace(/\s+/g, "")}` : "",
      }))
    );
  };

  // Actualizar una variante específica en la lista
  const updateVariantRow = (index: number, field: keyof VariantRow, value: any) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== index) return v;
        const updated = { ...v, [field]: value };
        // Si cambia la talla y hay un SKU base, autogeneramos el SKU variant
        if (field === "size" && baseSku) {
          const formattedSize = String(value).toUpperCase().replace(/\s+/g, "");
          updated.sku = formattedSize ? `${baseSku}-${formattedSize}` : baseSku;
        }
        return updated;
      })
    );
  };

  // Agregar fila de variante
  const addVariantRow = () => {
    setVariants((prev) => [...prev, { sku: baseSku ? `${baseSku}-` : "", size: "", initialStock: 0 }]);
  };

  // Quitar fila de variante
  const removeVariantRow = (index: number) => {
    if (variants.length === 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // Guardar formulario (crear o editar)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      let res;
      if (editingProduct) {
        // Editar
        res = await editProduct(editingProduct.id, {
          sku,
          name,
          category_id: categoryId,
          material_id: materialId,
          weight: Number(weight),
          price: Number(price),
          size: size || null,
        });
      } else {
        // Crear
        if (creationTab === "simple") {
          res = await createProduct({
            sku,
            name,
            category_id: categoryId,
            material_id: materialId,
            weight: Number(weight),
            price: Number(price),
            size: size || null,
            initial_stock: Number(initialStock),
          });
        } else {
          // Mayoreo (bulk variants)
          const invalid = variants.some((v) => !v.sku.trim() || !v.size.trim());
          if (invalid) {
            setErrorMsg("Todas las variantes agregadas deben tener SKU y Talla especificados.");
            return;
          }

          res = await createProductVariants({
            name,
            category_id: categoryId,
            material_id: materialId,
            weight: Number(weight),
            price: Number(price),
            variants: variants.map((v) => ({
              sku: v.sku.trim(),
              size: v.size.trim(),
              initial_stock: Number(v.initialStock) || 0,
            })),
          });
        }
      }

      if (res.success) {
        setIsModalOpen(false);
      } else {
        setErrorMsg(res.error || "Ocurrió un error al guardar el producto.");
      }
    });
  };

  // Filtrado de productos en cliente
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || p.category_id === selectedCategory;
    const matchesMaterial =
      selectedMaterial === "all" || p.material_id === selectedMaterial;

    return matchesSearch && matchesCategory && matchesMaterial;
  });

  return (
    <div className="space-y-6">
      {/* Controles de Búsqueda y Filtro */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm">
        <div className="flex flex-1 flex-col gap-4 sm:flex-row">
          {/* Barra de búsqueda */}
          <div className="relative flex-1 max-w-md">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-neutral-400" />
            </div>
            <input
              type="text"
              placeholder="Buscar por SKU o Nombre..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="block w-full border border-neutral-200 bg-stone-50 pl-10 pr-4 py-2 font-sans text-xs uppercase tracking-wider text-neutral-800 placeholder-neutral-400 transition-all focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
            />
          </div>

          {/* Filtro de Categoría */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="block w-full border border-neutral-200 bg-stone-50 pl-3 pr-8 py-2 font-sans text-xs uppercase tracking-wider text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
            >
              <option value="all">Todas las Categorías</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro de Material */}
          <div className="relative">
            <select
              value={selectedMaterial}
              onChange={(e) => setSelectedMaterial(e.target.value)}
              className="block w-full border border-neutral-200 bg-stone-50 pl-3 pr-8 py-2 font-sans text-xs uppercase tracking-wider text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
            >
              <option value="all">Todos los Materiales</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.purity})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Botón de Agregar (Solo Dueños) */}
        {isOwner && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center justify-center gap-2 bg-neutral-900 px-4 py-2.5 font-sans text-xs uppercase tracking-widest font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white transition-all rounded-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva Joya</span>
          </button>
        )}
      </div>

      {/* Tabla de Productos de Lujo */}
      <div className="border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 rounded-sm overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-stone-50/50 dark:bg-neutral-900/50 font-sans text-[10px] uppercase tracking-widest text-neutral-400 font-semibold">
                <th className="px-6 py-4">Código (SKU)</th>
                <th className="px-6 py-4">Joya</th>
                <th className="px-6 py-4">Talla</th>
                <th className="px-6 py-4">Categoría</th>
                <th className="px-6 py-4">Material / Pureza</th>
                <th className="px-6 py-4 text-right">Peso</th>
                <th className="px-6 py-4 text-right">Precio unitario</th>
                <th className="px-6 py-4 text-right">Disponibles</th>
                {isOwner && <th className="px-6 py-4 text-center">Acción</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 font-sans text-xs text-neutral-700 dark:text-neutral-300">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={isOwner ? 9 : 8}
                    className="px-6 py-12 text-center text-neutral-400"
                  >
                    No se encontraron joyas en el catálogo.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/50 dark:hover:bg-neutral-800/10">
                    <td className="px-6 py-4 font-mono font-semibold tracking-wider text-neutral-900 dark:text-white">
                      {p.sku}
                    </td>
                    <td className="px-6 py-4 font-serif text-sm font-medium text-neutral-900 dark:text-white">
                      {p.name}
                    </td>
                    <td className="px-6 py-4 font-mono">
                      {p.size || <span className="text-neutral-400">-</span>}
                    </td>
                    <td className="px-6 py-4">{p.categories?.name}</td>
                    <td className="px-6 py-4">
                      {p.materials?.name} ({p.materials?.purity})
                    </td>
                    <td className="px-6 py-4 text-right font-mono">
                      {p.weight.toFixed(2)} g
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-medium text-neutral-900 dark:text-white">
                      ${p.price.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right font-mono">
                      <span className={`inline-block px-2 py-0.5 rounded-sm ${
                        p.stock_actual > 0 
                          ? "text-neutral-800 dark:text-neutral-200" 
                          : "text-red-500 font-semibold bg-red-950/10"
                      }`}>
                        {p.stock_actual}
                      </span>
                    </td>
                    {isOwner && (
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleOpenEditModal(p)}
                          className="p-1.5 text-neutral-500 hover:text-yellow-700 dark:hover:text-yellow-600 transition-colors"
                          title="Editar producto"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Minimalista de Lujo */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-neutral-950/60 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          />

          <div className={`relative w-full border border-neutral-200 bg-white p-8 dark:border-neutral-800 dark:bg-neutral-900 shadow-2xl rounded-sm transition-all duration-300 ${creationTab === "wholesale" && !editingProduct ? "max-w-3xl" : "max-w-lg"}`}>
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 dark:hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="font-serif text-xl font-medium text-neutral-900 dark:text-white mb-4">
              {editingProduct ? "Editar Joya" : "Registrar Nueva Joya"}
            </h3>

            {/* Selector de pestañas para creación */}
            {!editingProduct && (
              <div className="flex border-b border-neutral-200 dark:border-neutral-800 mb-6 font-sans text-xs">
                <button
                  type="button"
                  onClick={() => setCreationTab("simple")}
                  className={`pb-2 pr-6 font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    creationTab === "simple"
                      ? "border-b-2 border-yellow-700 text-neutral-900 dark:text-white"
                      : "text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                  }`}
                >
                  Joya Única
                </button>
                <button
                  type="button"
                  onClick={() => setCreationTab("wholesale")}
                  className={`pb-2 px-6 font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    creationTab === "wholesale"
                      ? "border-b-2 border-yellow-700 text-neutral-900 dark:text-white"
                      : "text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
                  }`}
                >
                  Lote de Joyas (Tallas)
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-center gap-2 border border-red-500/20 bg-red-950/10 px-4 py-3 text-xs text-red-500 mb-6 rounded-sm">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Sección 1: Datos Comunes */}
              <div className="space-y-5">
                {/* Nombre de la pieza */}
                <div>
                  <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                    Nombre de la Joya
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Anillo Solitario Oro Rosado"
                    className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  />
                </div>

                {/* Categoría y Material */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                      Categoría
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                      Material / Pureza
                    </label>
                    <select
                      value={materialId}
                      onChange={(e) => setMaterialId(e.target.value)}
                      className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    >
                      {materials.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.purity})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Peso y Precio */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                      Peso base (g)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={weight || ""}
                      onChange={(e) => setWeight(Number(e.target.value))}
                      placeholder="0.00"
                      className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-mono text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                      Precio (MXN)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={price || ""}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      placeholder="0.00"
                      className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-mono text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Sección 2: Talla, SKU y Stock según la pestaña */}
              {editingProduct || creationTab === "simple" ? (
                <div className="space-y-5 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                  {/* Fila Simple: SKU y Talla */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-1">
                        Código / SKU (Único)
                      </label>
                      <input
                        type="text"
                        required
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="Ej. AN-ORO-001"
                        className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-mono text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                        Talla / Medida (Opcional)
                      </label>
                      <input
                        type="text"
                        value={size}
                        onChange={(e) => setSize(e.target.value)}
                        placeholder="Ej. 6, M, 45cm, Ajustable"
                        className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Stock Inicial en Simple */}
                  {!editingProduct && (
                    <div>
                      <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                        Cantidad Inicial
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={initialStock}
                        onChange={(e) => setInitialStock(Math.max(0, parseInt(e.target.value) || 0))}
                        className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-mono text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              ) : (
                /* MODO MAYOREO: Variante de tallas y SKUs en lote */
                <div className="space-y-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                  {/* SKU Base para autocompletar */}
                  <div>
                    <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-1">
                      Código base (Opcional)
                    </label>
                    <input
                      type="text"
                      value={baseSku}
                      onChange={(e) => handleBaseSkuChange(e.target.value)}
                      placeholder="Ej. AN-ORO-001"
                      className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-mono text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-sans text-[9px] uppercase tracking-widest text-neutral-400 font-bold">
                        Lista de Tallas / Medidas
                      </span>
                      <button
                        type="button"
                        onClick={addVariantRow}
                        className="text-[9px] font-sans uppercase tracking-wider text-yellow-700 hover:text-yellow-600 font-bold border border-yellow-700/20 px-2.5 py-1 rounded-sm bg-yellow-950/5 cursor-pointer"
                      >
                        + Agregar Talla
                      </button>
                    </div>

                    <div className="max-h-52 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                      {variants.map((v, idx) => (
                        <div key={idx} className="flex gap-3 items-end bg-stone-50/50 dark:bg-neutral-950/10 p-3 rounded-sm border border-neutral-200/50 dark:border-neutral-800/40">
                          <div className="w-1/4">
                            <label className="block text-[8px] uppercase tracking-wider text-neutral-400 mb-1">
                              Talla
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Ej. 6, M"
                              value={v.size}
                              onChange={(e) => updateVariantRow(idx, "size", e.target.value)}
                              className="block w-full border border-neutral-200 bg-stone-50 px-2 py-1.5 font-sans text-xs text-neutral-800 dark:text-neutral-200 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                            />
                          </div>
                          <div className="flex-1">
                            <label className="block text-[8px] uppercase tracking-wider text-neutral-400 mb-1">
                              SKU Variante
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Ej. AN-ORO-001-6"
                              value={v.sku}
                              onChange={(e) => updateVariantRow(idx, "sku", e.target.value)}
                              className="block w-full border border-neutral-200 bg-stone-50 px-2 py-1.5 font-mono text-xs text-neutral-800 dark:text-neutral-200 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                            />
                          </div>
                          <div className="w-1/4">
                            <label className="block text-[8px] uppercase tracking-wider text-neutral-400 mb-1">
                              Cantidad
                            </label>
                            <input
                              type="number"
                              min="0"
                              required
                              value={v.initialStock || ""}
                              onChange={(e) => updateVariantRow(idx, "initialStock", Math.max(0, parseInt(e.target.value) || 0))}
                              placeholder="0"
                              className="block w-full border border-neutral-200 bg-stone-50 px-2 py-1.5 font-mono text-xs text-neutral-800 dark:text-neutral-200 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={variants.length === 1}
                            onClick={() => removeVariantRow(idx)}
                            className="p-1.5 text-neutral-400 hover:text-red-500 disabled:opacity-30 transition-colors cursor-pointer"
                            title="Quitar variante"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Botón Guardar */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex w-full justify-center bg-yellow-700 px-4 py-3 font-sans text-xs uppercase tracking-widest font-semibold text-neutral-950 hover:bg-yellow-600 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : editingProduct ? (
                    "Guardar Cambios"
                  ) : (
                    "Registrar Joya"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
