"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logout } from "@/app/actions/auth";
import ThemeToggle from "./theme-toggle";
import {
  Gem,
  History,
  Menu,
  Settings,
  Sparkles,
  X,
  LogOut,
  User,
  Shield,
  Loader2,
  LayoutDashboard,
} from "lucide-react";

interface DashboardShellProps {
  children: React.ReactNode;
  profile: {
    id: string;
    name: string;
    role: "owner" | "seller";
  } | null;
}

export default function DashboardShell({ children, profile }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const roleLabel = profile?.role === "owner" ? "Dueña" : "Vendedor/a";

  const handleLogout = async () => {
    setIsLoggingOut(true);
    const result = await logout();
    if (result.success) {
      router.push("/login");
      router.refresh();
    } else {
      setIsLoggingOut(false);
      alert("Error al cerrar sesión");
    }
  };

  const navItems = [
    {
      name: "Inicio / Resumen",
      href: "/dashboard",
      icon: LayoutDashboard,
      roles: ["owner", "seller"],
    },
    {
      name: "Registrar Ventas / Caja",
      href: "/dashboard/pos",
      icon: Sparkles,
      roles: ["owner", "seller"],
    },
    {
      name: "Mis Joyas / Inventario",
      href: "/dashboard/inventory",
      icon: Gem,
      roles: ["owner", "seller"],
    },
    {
      name: "Historial de Movimientos",
      href: "/dashboard/ledger",
      icon: History,
      roles: ["owner", "seller"],
    },
    {
      name: "Configuración / Categorías",
      href: "/dashboard/settings",
      icon: Settings,
      roles: ["owner"],
    },
  ];

  const filteredItems = navItems.filter((item) =>
    item.roles.includes(profile?.role || "seller")
  );

  return (
    <div className="flex h-screen overflow-hidden bg-stone-50 dark:bg-neutral-950">
      {/* Sidebar para desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-neutral-200 md:bg-white md:dark:border-neutral-800 md:dark:bg-neutral-900">
        {/* Header del Sidebar */}
        <div className="flex h-20 items-center justify-center px-6 border-b border-neutral-200 dark:border-neutral-800">
          <Link href="/dashboard" className="flex flex-col items-center">
            <span className="font-serif text-2xl tracking-widest text-yellow-700">
              AUREA
            </span>
            <span className="font-sans text-[9px] uppercase tracking-widest text-neutral-400">
              Inventario Joyería
            </span>
          </Link>
        </div>

        {/* Links de Navegación */}
        <nav className="flex-1 space-y-1 px-4 py-6 overflow-y-auto">
          {filteredItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 font-sans text-xs uppercase tracking-wider rounded-sm transition-all duration-200 ${
                  isActive
                    ? "bg-neutral-900 text-yellow-500 dark:bg-neutral-100 dark:text-neutral-950 font-semibold shadow-sm"
                    : "text-neutral-600 hover:bg-stone-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/40 dark:hover:text-neutral-100"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Perfil de Usuario y Logout */}
        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-stone-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                {profile?.role === "owner" ? (
                  <Shield className="h-4 w-4 text-yellow-700" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
              <div className="flex flex-col">
                <span className="font-sans text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate max-w-[120px]">
                  {profile?.name || "Cargando..."}
                </span>
                <span className="font-sans text-[9px] uppercase tracking-widest text-neutral-400">
                  {roleLabel}
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              title="Cerrar sesión"
              className="p-2 text-neutral-500 hover:text-yellow-700 dark:text-neutral-400 dark:hover:text-yellow-600 transition-colors"
            >
              {isLoggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Sidebar para móvil (Drawer) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-neutral-950/60 transition-opacity backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="relative flex w-full max-w-xs flex-1 flex-col bg-white dark:bg-neutral-900 pt-5 pb-4">
            <div className="absolute top-0 right-0 -mr-12 pt-2">
              <button
                type="button"
                className="ml-1 flex h-10 w-10 items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>

            {/* Logo en Móvil */}
            <div className="flex flex-shrink-0 items-center px-6 pb-6 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex flex-col">
                <span className="font-serif text-2xl tracking-widest text-yellow-700">
                  AUREA
                </span>
                <span className="font-sans text-[9px] uppercase tracking-widest text-neutral-400">
                  Gestión de Inventario
                </span>
              </div>
            </div>

            {/* Links Móviles */}
            <nav className="mt-5 flex-1 space-y-1 px-4 overflow-y-auto">
              {filteredItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 font-sans text-xs uppercase tracking-wider rounded-sm transition-all duration-200 ${
                      isActive
                        ? "bg-neutral-900 text-yellow-500 dark:bg-neutral-100 dark:text-neutral-950 font-semibold"
                        : "text-neutral-600 hover:bg-stone-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/40 dark:hover:text-neutral-100"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            {/* Perfil en Móvil */}
            <div className="p-4 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-sans text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      {profile?.name}
                    </span>
                    <span className="font-sans text-[9px] uppercase tracking-widest text-neutral-400">
                      {roleLabel}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="p-2 text-neutral-500 hover:text-yellow-700 dark:text-neutral-400"
                >
                  {isLoggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header móvil */}
        <header className="flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-4 dark:border-neutral-800 dark:bg-neutral-900 md:px-8">
          <div className="flex items-center">
            <button
              type="button"
              className="p-2 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 md:hidden"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </button>
            <h2 className="ml-4 font-serif text-lg font-medium tracking-wide text-neutral-800 dark:text-white capitalize md:ml-0 md:text-xl">
              {pathname === "/dashboard"
                ? "Inicio / Resumen"
                : pathname === "/dashboard/pos"
                ? "Registrar Ventas / Caja"
                : pathname === "/dashboard/inventory"
                ? "Mis Joyas / Inventario"
                : pathname === "/dashboard/ledger"
                ? "Historial de Movimientos"
                : pathname === "/dashboard/settings"
                ? "Configuración / Categorías"
                : "Aurea"}
            </h2>
          </div>

          {/* Badge de Rol en Header */}
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden font-sans text-xs text-neutral-500 dark:text-neutral-400 md:block">
              Sesión de: <span className="font-semibold">{profile?.name}</span>
            </div>
            <span className="rounded-full bg-neutral-100 border border-neutral-200 px-3 py-1 font-sans text-[10px] uppercase tracking-wider text-neutral-600 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-300">
              {roleLabel}
            </span>
          </div>
        </header>

        {/* Dynamic page content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-stone-50 dark:bg-neutral-950">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
