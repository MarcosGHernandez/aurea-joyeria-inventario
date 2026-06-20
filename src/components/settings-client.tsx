"use client";

import { useState, useTransition } from "react";
import {
  createCategory,
  deleteCategory,
  createMaterial,
  deleteMaterial,
} from "@/app/actions/inventory";
import { Plus, Trash2, Loader2, AlertTriangle, Check } from "lucide-react";

interface Category {
  id: string;
  name: string;
  description: string | null;
}

interface Material {
  id: string;
  name: string;
  purity: string;
}

interface SettingsClientProps {
  categories: Category[];
  materials: Material[];
}

export default function SettingsClient({
  categories,
  materials,
}: SettingsClientProps) {
  const [isPending, startTransition] = useTransition();

  // Category form states
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catError, setCatError] = useState<string | null>(null);
  const [catSuccess, setCatSuccess] = useState<string | null>(null);

  // Material form states
  const [matName, setMatName] = useState("");
  const [matPurity, setMatPurity] = useState("");
  const [matError, setMatError] = useState<string | null>(null);
  const [matSuccess, setMatSuccess] = useState<string | null>(null);

  // Deletion loading states
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Guardar nueva categoría
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    setCatSuccess(null);

    startTransition(async () => {
      const res = await createCategory({
        name: catName,
        description: catDesc,
      });

      if (res.success) {
        setCatName("");
        setCatDesc("");
        setCatSuccess("Categoría agregada exitosamente.");
        setTimeout(() => setCatSuccess(null), 3000);
      } else {
        setCatError(res.error || "Ocurrió un error.");
      }
    });
  };

  // Eliminar categoría
  const handleDeleteCategory = (id: string, name: string) => {
    if (!confirm(`¿Está seguro de que desea eliminar la categoría "${name}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    setCatError(null);
    setDeletingId(id);

    startTransition(async () => {
      const res = await deleteCategory(id);
      setDeletingId(null);

      if (res.success) {
        setCatSuccess("Categoría eliminada exitosamente.");
        setTimeout(() => setCatSuccess(null), 3000);
      } else {
        setCatError(res.error || "Error al eliminar categoría.");
      }
    });
  };

  // Guardar nuevo material
  const handleCreateMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    setMatError(null);
    setMatSuccess(null);

    startTransition(async () => {
      const res = await createMaterial({
        name: matName,
        purity: matPurity,
      });

      if (res.success) {
        setMatName("");
        setMatPurity("");
        setMatSuccess("Material agregado exitosamente.");
        setTimeout(() => setMatSuccess(null), 3000);
      } else {
        setMatError(res.error || "Ocurrió un error.");
      }
    });
  };

  // Eliminar material
  const handleDeleteMaterial = (id: string, name: string) => {
    if (!confirm(`¿Está seguro de que desea eliminar el material "${name}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    setMatError(null);
    setDeletingId(id);

    startTransition(async () => {
      const res = await deleteMaterial(id);
      setDeletingId(null);

      if (res.success) {
        setMatSuccess("Material eliminado exitosamente.");
        setTimeout(() => setMatSuccess(null), 3000);
      } else {
        setMatError(res.error || "Error al eliminar material.");
      }
    });
  };

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
      {/* Sección 1: Categorías */}
      <div className="space-y-6">
        <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm">
          <h3 className="font-serif text-lg font-medium text-neutral-900 dark:text-white mb-4">
            Categorías de Joyería
          </h3>

          {catError && (
            <div className="flex items-center gap-2 border border-red-500/20 bg-red-950/10 px-4 py-3 text-xs text-red-500 mb-4 rounded-sm">
              <AlertTriangle className="h-4 w-4" />
              <span>{catError}</span>
            </div>
          )}

          {catSuccess && (
            <div className="flex items-center gap-2 border border-emerald-500/20 bg-emerald-950/10 px-4 py-3 text-xs text-emerald-600 dark:text-emerald-400 mb-4 rounded-sm">
              <Check className="h-4 w-4" />
              <span>{catSuccess}</span>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleCreateCategory} className="space-y-4">
            <div>
              <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                Nombre de la Categoría
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ej. Anillos, Pulseras, Dijes"
                className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                Descripción (Opcional)
              </label>
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Ej. Piezas de joyería para dedos"
                className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 bg-neutral-900 px-4 py-2 font-sans text-xs uppercase tracking-widest font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white transition-all rounded-sm disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Agregar Categoría</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Lista de Categorías */}
        <div className="border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 rounded-sm overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 bg-stone-50/50 dark:bg-neutral-900/50">
            <span className="font-sans text-[10px] uppercase tracking-widest text-neutral-400 font-semibold">
              Categorías Existentes ({categories.length})
            </span>
          </div>
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800 font-sans text-xs">
            {categories.length === 0 ? (
              <li className="px-6 py-6 text-center text-neutral-400">
                No hay categorías registradas.
              </li>
            ) : (
              categories.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between px-6 py-4 hover:bg-stone-50/50 dark:hover:bg-neutral-800/10 transition-colors"
                >
                  <div className="space-y-0.5">
                    <span className="font-serif text-sm font-semibold text-neutral-900 dark:text-white">
                      {c.name}
                    </span>
                    {c.description && (
                      <span className="block text-neutral-400 text-[11px]">
                        {c.description}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteCategory(c.id, c.name)}
                    disabled={deletingId === c.id}
                    className="p-1 text-neutral-400 hover:text-red-500 dark:hover:text-red-400 transition-colors disabled:opacity-50"
                  >
                    {deletingId === c.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      {/* Sección 2: Materiales */}
      <div className="space-y-6">
        <div className="border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 rounded-sm">
          <h3 className="font-serif text-lg font-medium text-neutral-900 dark:text-white mb-4">
            Materiales / Metales
          </h3>

          {matError && (
            <div className="flex items-center gap-2 border border-red-500/20 bg-red-950/10 px-4 py-3 text-xs text-red-500 mb-4 rounded-sm">
              <AlertTriangle className="h-4 w-4" />
              <span>{matError}</span>
            </div>
          )}

          {matSuccess && (
            <div className="flex items-center gap-2 border border-emerald-500/20 bg-emerald-950/10 px-4 py-3 text-xs text-emerald-600 dark:text-emerald-400 mb-4 rounded-sm">
              <Check className="h-4 w-4" />
              <span>{matSuccess}</span>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleCreateMaterial} className="space-y-4">
            <div>
              <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                Nombre del Material
              </label>
              <input
                type="text"
                required
                value={matName}
                onChange={(e) => setMatName(e.target.value)}
                placeholder="Ej. Oro, Plata, Platino"
                className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-sans text-[9px] uppercase tracking-wider text-neutral-400 mb-1">
                Pureza / Quilataje
              </label>
              <input
                type="text"
                required
                value={matPurity}
                onChange={(e) => setMatPurity(e.target.value)}
                placeholder="Ej. 24K, 18K, 14K, 925, Baño de Oro"
                className="block w-full border border-neutral-200 bg-stone-50 px-3 py-2 font-sans text-xs text-neutral-800 focus:border-yellow-700 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 bg-neutral-900 px-4 py-2 font-sans text-xs uppercase tracking-widest font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white transition-all rounded-sm disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Agregar Material</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Lista de Materiales */}
        <div className="border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 rounded-sm overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 bg-stone-50/50 dark:bg-neutral-900/50">
            <span className="font-sans text-[10px] uppercase tracking-widest text-neutral-400 font-semibold">
              Materiales Existentes ({materials.length})
            </span>
          </div>
          <ul className="divide-y divide-neutral-100 dark:divide-neutral-800 font-sans text-xs">
            {materials.length === 0 ? (
              <li className="px-6 py-6 text-center text-neutral-400">
                No hay materiales registrados.
              </li>
            ) : (
              materials.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between px-6 py-4 hover:bg-stone-50/50 dark:hover:bg-neutral-800/10 transition-colors"
                >
                  <div className="space-y-0.5">
                    <span className="font-serif text-sm font-semibold text-neutral-900 dark:text-white">
                      {m.name}
                    </span>
                    <span className="block font-mono text-neutral-400 text-[10px] uppercase tracking-wider">
                      Pureza: {m.purity}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDeleteMaterial(m.id, m.name)}
                    disabled={deletingId === m.id}
                    className="p-1 text-neutral-400 hover:text-red-500 dark:hover:text-red-400 transition-colors disabled:opacity-50"
                  >
                    {deletingId === m.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
