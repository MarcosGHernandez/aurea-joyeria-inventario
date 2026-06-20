"use client";

import { useTheme } from "./theme-provider";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 border border-neutral-200 dark:border-neutral-800 hover:bg-stone-100 dark:hover:bg-neutral-800/40 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white transition-all rounded-sm duration-200"
      title={theme === "light" ? "Activar Modo Oscuro" : "Activar Modo Claro"}
      aria-label="Cambiar tema"
    >
      {theme === "light" ? (
        <Moon className="h-4 w-4" />
      ) : (
        <Sun className="h-4 w-4" />
      )}
    </button>
  );
}
