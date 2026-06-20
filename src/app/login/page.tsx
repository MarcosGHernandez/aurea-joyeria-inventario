"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { login } from "@/app/actions/auth";
import { Loader2 } from "lucide-react";
import ThemeToggle from "@/components/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(login, null);

  // Redirigir si el login fue exitoso
  useEffect(() => {
    if (state?.success) {
      router.push("/dashboard");
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-stone-50 text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100 px-6 py-12 relative transition-colors duration-200">
      {/* Selector de tema flotante */}
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-8">
        {/* Header Elegante */}
        <div className="text-center">
          <h1 className="font-serif text-5xl tracking-widest text-yellow-700">
            AUREA
          </h1>
          <p className="mt-3 font-sans text-xs uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
            Gestión de Inventario de Alta Gama
          </p>
        </div>

        {/* Tarjeta del Formulario */}
        <div className="border border-neutral-200 bg-white p-8 shadow-xl rounded-sm dark:border-neutral-850 dark:bg-neutral-950">
          <form action={formAction} className="space-y-6">
            <div>
              <label
                htmlFor="email"
                className="block font-sans text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
              >
                Correo Electrónico
              </label>
              <div className="mt-2">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="admin@aureajoyeria.com"
                  className="block w-full border border-neutral-200 bg-stone-50 px-4 py-3 font-sans text-sm text-neutral-900 placeholder-neutral-400 shadow-sm transition-all focus:border-yellow-700 focus:outline-none focus:ring-1 focus:ring-yellow-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:placeholder-neutral-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block font-sans text-xs uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                >
                  Contraseña
                </label>
              </div>
              <div className="mt-2">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  className="block w-full border border-neutral-200 bg-stone-50 px-4 py-3 font-sans text-sm text-neutral-900 placeholder-neutral-400 shadow-sm transition-all focus:border-yellow-700 focus:outline-none focus:ring-1 focus:ring-yellow-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:placeholder-neutral-500"
                />
              </div>
            </div>

            {/* Error Feedback */}
            {state?.error && (
              <div className="border border-yellow-750/30 bg-yellow-950/5 px-4 py-3 text-xs text-yellow-700 dark:bg-yellow-950/20 dark:text-yellow-600">
                {state.error}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={isPending}
                className="flex w-full justify-center bg-yellow-700 px-4 py-3 font-sans text-xs uppercase tracking-widest font-semibold text-neutral-950 transition-all hover:bg-yellow-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-600 disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin text-neutral-950" />
                ) : (
                  "Acceder al Sistema"
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center font-sans text-[10px] uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          SISTEMA DE SEGURIDAD TRANSACCIONAL INMUTABLE
        </div>
      </div>
    </div>
  );
}
