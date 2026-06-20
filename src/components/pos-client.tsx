"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { recordLedgerEntry, createCategory } from "@/app/actions/inventory";
import { Gem, ShoppingBag, ArrowRight, Check, AlertTriangle, Loader2, Sparkles } from "lucide-react";

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  weight: number;
  price: number;
  stock_actual: number;
  category_id: string;
  material_id: string;
  categories: { name: string } | null;
  materials: { name: string; purity: string } | null;
}

interface POSClientProps {
  initialProducts: any[];
  categories: any[];
  userRole: "owner" | "seller";
}

export default function POSClient({
  initialProducts,
  categories,
  userRole,
}: POSClientProps) {
  const [products, setProducts] = useState<any[]>(initialProducts);
  const [categoriesState, setCategoriesState] = useState<any[]>(categories);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmingSale, setConfirmingSale] = useState(false);

  // States for new category creation
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  // Re-enfocar el input después de registrar la venta o cambiar de filtro
  const focusSearchInput = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  // Autofocus inicial al cargar
  useEffect(() => {
    focusSearchInput();
  }, []);

  // Filtrado de productos en tiempo real basado en query (nombre, SKU o categoría) y categoría seleccionada
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase()) ||
      (p.categories?.name && p.categories.name.toLowerCase().includes(query.toLowerCase()));
    const matchesCategory =
      selectedCategory === "all" || p.category_id === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // UX DE ESCÁNER DE CÓDIGO DE BARRAS:
  // Si la búsqueda (query) coincide exactamente con el SKU de un producto filtrado, seleccionarlo directamente
  useEffect(() => {
    if (query.trim() === "") return;

    const exactMatch = filteredProducts.find(
      (p) => p.sku.toLowerCase() === query.trim().toLowerCase()
    );

    if (exactMatch && exactMatch.stock_actual > 0) {
      setSelectedProduct(exactMatch);
      setQuantity(1);
      setQuery(""); // Limpiar búsqueda para la siguiente lectura
      setConfirmingSale(false);
      setErrorMessage(null);
    }
  }, [query, filteredProducts]);

  // Al presionar Enter en el buscador, si hay un solo resultado, seleccionarlo
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredProducts.length === 1 && filteredProducts[0].stock_actual > 0) {
      handleSelectProduct(filteredProducts[0]);
    }
  };

  // Seleccionar producto para venta
  const handleSelectProduct = (product: Product) => {
    if (product.stock_actual <= 0) return;
    setSelectedProduct(product);
    setQuantity(1);
    setConfirmingSale(false);
    setErrorMessage(null);
  };

  // Registrar venta
  const handleRecordSale = async () => {
    if (!selectedProduct) return;

    if (quantity > selectedProduct.stock_actual) {
      setErrorMessage("La cantidad solicitada supera el stock actual disponible.");
      setConfirmingSale(false);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const res = await recordLedgerEntry({
      product_id: selectedProduct.id,
      tipo_movimiento: "venta",
      cantidad: quantity,
      notas: notes || `Venta POS - SKU: ${selectedProduct.sku}`,
    });

    setIsSubmitting(false);

    if (res.success) {
      setSuccessMessage(`Venta registrada: ${quantity}x ${selectedProduct.name}`);
      
      // Actualizar stock de forma local e inmediata en la lista de productos
      setProducts((prevProducts) =>
        prevProducts.map((p) =>
          p.id === selectedProduct.id
            ? { ...p, stock_actual: p.stock_actual - quantity }
            : p
        )
      );

      // Limpiar selección
      setSelectedProduct(null);
      setQuantity(1);
      setNotes("");
      setConfirmingSale(false);

      // Desvanecer notificación y reenfocar
      setTimeout(() => {
        setSuccessMessage(null);
        focusSearchInput();
      }, 3000);
    } else {
      setErrorMessage(res.error || "Ocurrió un error al registrar la venta.");
      setConfirmingSale(false);
    }
  };

  // Cancelar selección actual
  const handleCancelSelection = () => {
    setSelectedProduct(null);
    setConfirmingSale(false);
    setErrorMessage(null);
    focusSearchInput();
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Columna Izquierda: Buscador, Categorías y Grid de Catálogo */}
      <div className="lg:col-span-7 space-y-6 flex flex-col h-[calc(100vh-10rem)] overflow-hidden">
        {/* Buscador de Código/Nombre */}
        <div className="border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Escanee el código de la joya o escriba el nombre para buscar..."
              className="block w-full border border-neutral-200 bg-stone-50 pl-4 pr-12 py-3 font-sans text-xs uppercase tracking-wider text-neutral-800 placeholder-neutral-400 dark:placeholder-neutral-500 transition-all focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
            />
            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
              <Sparkles className="h-4 w-4 text-neutral-400" />
            </div>
          </form>
        </div>

        {/* Pestañas de Categoría */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-neutral-200 items-center">
          <button
            onClick={() => {
              setSelectedCategory("all");
              focusSearchInput();
            }}
            className={`px-4 py-2 font-sans text-[10px] uppercase tracking-widest font-semibold border rounded-sm transition-all whitespace-nowrap cursor-pointer ${
              selectedCategory === "all"
                ? "bg-neutral-900 text-yellow-500 border-neutral-900 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100"
                : "bg-white border-neutral-200 text-neutral-500 hover:text-neutral-900 dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            Todos
          </button>
          {categoriesState.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSelectedCategory(cat.id);
                focusSearchInput();
              }}
              className={`px-4 py-2 font-sans text-[10px] uppercase tracking-widest font-semibold border rounded-sm transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-neutral-900 text-yellow-500 border-neutral-900 dark:bg-neutral-100 dark:text-neutral-950 dark:border-neutral-100"
                  : "bg-white border-neutral-200 text-neutral-500 hover:text-neutral-900 dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-400 dark:hover:text-white"
              }`}
            >
              {cat.name}
            </button>
          ))}
          {userRole === "owner" && (
            <button
              onClick={() => {
                setShowNewCategoryModal(true);
                setCategoryError(null);
              }}
              className="px-4 py-2 font-sans text-[10px] uppercase tracking-widest font-semibold border border-dashed border-neutral-300 bg-stone-50/50 text-neutral-500 hover:text-neutral-900 hover:border-neutral-400 dark:bg-neutral-950/20 dark:border-neutral-800 dark:text-neutral-400 dark:hover:text-white transition-all whitespace-nowrap rounded-sm cursor-pointer"
            >
              + Nueva Categoría
            </button>
          )}
        </div>

        {/* Notificación de éxito flotante */}
        {successMessage && (
          <div className="flex items-center gap-3 border border-emerald-500/20 bg-emerald-950/10 px-6 py-3 text-xs text-emerald-600 dark:text-emerald-400 rounded-sm">
            <Check className="h-4 w-4" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Grid de Productos (Catálogo) */}
        <div className="flex-1 overflow-y-auto pr-1">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-sm text-neutral-400">
              <span className="text-xs uppercase tracking-widest font-sans">No hay piezas que coincidan</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => {
                const isSelected = selectedProduct?.id === p.id;
                const isOut = p.stock_actual <= 0;
                return (
                  <button
                    key={p.id}
                    disabled={isOut}
                    onClick={() => handleSelectProduct(p)}
                    className={`group border text-left p-4 rounded-sm transition-all duration-200 flex flex-col justify-between h-40 ${
                      isSelected
                        ? "border-yellow-700 bg-yellow-950/5 ring-1 ring-yellow-700"
                        : isOut
                        ? "border-neutral-200/50 bg-stone-100/30 dark:border-neutral-800/30 dark:bg-neutral-950/30 opacity-50 cursor-not-allowed"
                        : "border-neutral-200 bg-white hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[9px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500 group-hover:text-yellow-750 transition-colors">
                          {p.sku}
                        </span>
                        {p.stock_actual <= 3 && (
                          <span className={`font-sans text-[8px] uppercase tracking-widest px-1.5 py-0.5 rounded-sm font-semibold ${
                            p.stock_actual === 0
                              ? "bg-red-950/20 text-red-500"
                              : "bg-yellow-950/20 text-yellow-600"
                          }`}>
                            {p.stock_actual === 0 ? "Agotado" : `Últimos ${p.stock_actual}`}
                          </span>
                        )}
                      </div>
                      <h4 className="font-serif text-xs font-semibold text-neutral-900 dark:text-white line-clamp-2 mt-1">
                        {p.name}
                      </h4>
                    </div>

                    <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-end justify-between font-sans">
                      <div className="text-[9px] text-neutral-400 uppercase">
                        <span>{p.materials?.purity}</span>
                        <span className="mx-1">•</span>
                        <span>{p.weight}g</span>
                        {p.size && (
                          <>
                            <span className="mx-1">•</span>
                            <span className="text-yellow-700 dark:text-yellow-600 font-semibold">Talla {p.size}</span>
                          </>
                        )}
                      </div>
                      <span className="font-mono text-xs font-bold text-neutral-900 dark:text-white">
                        ${p.price.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Columna Derecha: Panel de Cobro */}
      <div className="lg:col-span-5">
        {!selectedProduct ? (
          <div className="flex flex-col items-center justify-center border border-dashed border-neutral-300 dark:border-neutral-800 h-64 p-6 bg-white dark:bg-neutral-900 text-center rounded-sm">
            <ShoppingBag className="h-10 w-10 text-neutral-300 dark:text-neutral-700 mb-3" />
            <h4 className="font-serif text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Registrar Venta
            </h4>
            <p className="font-sans text-xs text-neutral-400 mt-1 max-w-[200px]">
              Selecciona una joya de la lista o lee su código con el escáner.
            </p>
          </div>
        ) : (
          <div className="border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 rounded-sm overflow-hidden">
            {/* Detalles del Producto */}
            <div className="p-6 space-y-6">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-sans text-[9px] uppercase tracking-widest text-neutral-400 font-semibold">
                    Cobrar Joya
                  </span>
                  <h3 className="font-serif text-xl font-medium text-neutral-900 dark:text-white mt-1">
                    {selectedProduct.name}
                  </h3>
                  <div className="flex items-center gap-2 font-mono text-[10px] text-neutral-500 mt-1 uppercase">
                    <span>Código: {selectedProduct.sku}</span>
                  </div>
                </div>
                <button
                  onClick={handleCancelSelection}
                  className="font-sans text-[10px] uppercase tracking-wider text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                >
                  Cancelar
                </button>
              </div>

              {/* Especificaciones */}
              <div className="grid grid-cols-2 gap-4 border-y border-neutral-100 py-4 dark:border-neutral-800 font-sans text-xs">
                <div>
                  <span className="block text-neutral-400 uppercase text-[9px] tracking-wider mb-1">
                    Material / Quilataje
                  </span>
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {selectedProduct.materials?.name} ({selectedProduct.materials?.purity})
                  </span>
                </div>
                <div>
                  <span className="block text-neutral-400 uppercase text-[9px] tracking-wider mb-1">
                    Peso de la Joya
                  </span>
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {selectedProduct.weight}g
                  </span>
                </div>
                <div>
                  <span className="block text-neutral-400 uppercase text-[9px] tracking-wider mb-1">
                    Talla / Medida
                  </span>
                  <span className="font-mono text-neutral-800 dark:text-neutral-200">
                    {selectedProduct.size || "Única"}
                  </span>
                </div>
                <div>
                  <span className="block text-neutral-400 uppercase text-[9px] tracking-wider mb-1">
                    Precio unitario
                  </span>
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                    ${selectedProduct.price.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Cantidad y Notas */}
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="w-1/3">
                    <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1.5">
                      Cantidad a vender
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={selectedProduct.stock_actual}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-mono text-sm text-neutral-800 transition-all focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1.5">
                      Notas
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Venta en mostrador"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-sm text-neutral-800 transition-all focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                    />
                  </div>
                </div>

                {/* Subtotal */}
                <div className="flex justify-between items-center py-2 font-sans text-xs">
                  <span className="text-neutral-400 uppercase tracking-wider">Total Venta</span>
                  <span className="font-mono font-bold text-lg text-neutral-800 dark:text-neutral-100">
                    ${(selectedProduct.price * quantity).toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Confirmación de Venta (2 clics) */}
            <div className="border-t border-neutral-100 p-4 dark:border-neutral-800 bg-stone-50/50 dark:bg-neutral-900/50">
              {errorMessage && (
                <div className="flex items-center gap-2 border border-red-500/20 bg-red-950/10 px-4 py-3 text-xs text-red-500 mb-4 rounded-sm">
                  <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {!confirmingSale ? (
                <button
                  type="button"
                  onClick={() => setConfirmingSale(true)}
                  className="flex w-full items-center justify-center gap-2 bg-neutral-900 px-4 py-3 font-sans text-xs uppercase tracking-widest font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white transition-all rounded-sm"
                >
                  <span>Registrar Venta</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="font-sans text-xs text-center font-medium text-yellow-700 uppercase tracking-wider">
                    ¿Confirmar venta por ${(selectedProduct.price * quantity).toLocaleString("es-MX", { minimumFractionDigits: 2 })} MXN?
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmingSale(false)}
                      className="border border-neutral-300 dark:border-neutral-700 bg-transparent px-4 py-2.5 font-sans text-[10px] uppercase tracking-widest font-semibold text-neutral-500 hover:text-neutral-700 dark:hover:text-white transition-colors rounded-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleRecordSale}
                      disabled={isSubmitting}
                      className="flex items-center justify-center bg-yellow-700 text-neutral-950 px-4 py-2.5 font-sans text-[10px] uppercase tracking-widest font-semibold hover:bg-yellow-600 transition-all disabled:opacity-50 rounded-sm"
                    >
                      {isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Confirmar"
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal para agregar categoría */}
      {showNewCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 rounded-sm w-full max-w-sm space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100 dark:border-neutral-800">
              <h3 className="font-serif text-sm font-semibold text-neutral-900 dark:text-white uppercase tracking-wider">
                Nueva Categoría
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowNewCategoryModal(false);
                  focusSearchInput();
                }}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 font-sans text-[10px] uppercase tracking-wider cursor-pointer"
              >
                Cerrar
              </button>
            </div>

            {categoryError && (
              <div className="flex items-center gap-2 border border-red-500/20 bg-red-950/10 px-4 py-3 text-xs text-red-500 rounded-sm">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span>{categoryError}</span>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCategoryName.trim()) return;

                setIsCreatingCategory(true);
                setCategoryError(null);

                const res = await createCategory({
                  name: newCategoryName,
                  description: newCategoryDesc,
                });

                setIsCreatingCategory(false);

                if (res.success) {
                  // Agregar localmente
                  const tempId = Math.random().toString();
                  setCategoriesState((prev) => [
                    ...prev,
                    { id: tempId, name: newCategoryName, description: newCategoryDesc },
                  ]);
                  setNewCategoryName("");
                  setNewCategoryDesc("");
                  setShowNewCategoryModal(false);

                  // Mostrar mensaje temporal
                  setSuccessMessage(`Categoría "${newCategoryName}" agregada.`);
                  setTimeout(() => {
                    setSuccessMessage(null);
                    focusSearchInput();
                  }, 3000);
                } else {
                  setCategoryError(res.error || "Ocurrió un error.");
                }
              }}
              className="space-y-4 font-sans text-xs"
            >
              <div>
                <label className="block text-[9px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-1">
                  Nombre de la Categoría
                </label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Ej. Anillos, Collares, Dijes"
                  className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-1">
                  Descripción (Opcional)
                </label>
                <input
                  type="text"
                  value={newCategoryDesc}
                  onChange={(e) => setNewCategoryDesc(e.target.value)}
                  placeholder="Ej. Piezas exclusivas para dedos"
                  className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCategoryModal(false);
                    focusSearchInput();
                  }}
                  className="w-1/2 border border-neutral-300 dark:border-neutral-700 bg-transparent px-4 py-2.5 font-sans text-[10px] uppercase tracking-widest font-semibold text-neutral-500 hover:text-neutral-700 dark:hover:text-white transition-colors rounded-sm cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCategory}
                  className="w-1/2 flex items-center justify-center bg-neutral-900 px-4 py-2.5 font-sans text-[10px] uppercase tracking-widest font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white transition-all rounded-sm disabled:opacity-50 cursor-pointer"
                >
                  {isCreatingCategory ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Guardar"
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
