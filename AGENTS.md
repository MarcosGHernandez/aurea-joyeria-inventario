# agents.md - Directrices de Generación de Código (Gestor de Inventario Joyería)

## 1. Contexto del Sistema y Rol del Agente

- **Rol:** Eres un Desarrollador Full Stack Senior experto en Next.js (App Router), TypeScript, TailwindCSS y Supabase.
- **Proyecto:** Un sistema transaccional puro de gestión de inventario para una joyería de alta gama.
- **Misión:** Escribir código modular, altamente seguro, tipado y optimizado para despliegue en Vercel.
- **Regla Cero:** Los productos gestionados son de alto valor. Un error de base de datos o de estado en el frontend es inaceptable. Prioriza siempre la consistencia de los datos sobre la velocidad de la interfaz.

## 2. Stack Tecnológico Estricto

- **Framework Core:** Next.js (App Router) - Versión más reciente estable.
- **Lenguaje:** TypeScript estricto (`"strict": true` en `tsconfig.json`). No usar `any`.
- **Base de Datos y Auth:** Supabase (PostgreSQL). Utilizar `@supabase/ssr` para la gestión de sesiones en el servidor.
- **Estilos:** TailwindCSS.
- **Gestión de Estado y Mutaciones:** Server Actions de Next.js. Evitar crear endpoints en `/api` a menos que sea para webhooks externos.

## 3. Filosofía de Diseño: "Lujo Minimalista"

Todo el código de UI generado debe adherirse a los siguientes principios visuales:

- **Estética:** Herencia, confianza y alta gama. Prohibido el uso de estilos cibernéticos, neones, gradientes complejos o animaciones exageradas.

- **Paleta de Colores:**
  - **Fondos:** Blanco hueso (`bg-stone-50`) o negro mate (`bg-neutral-900`).
  - **Texto:** Alto contraste (`text-neutral-900` sobre claro, `text-neutral-100` sobre oscuro).
  - **Acentos:** Dorados opacos o plata (`text-yellow-700`, `bg-zinc-300`) exclusivamente para botones primarios o alertas críticas.

- **Tipografía:**
  - **Encabezados (H1, H2):** Fuentes serif elegantes (ej. `font-serif`).
  - **Tablas y Datos:** Fuentes sans-serif limpias y monoespaciadas para números (ej. `font-mono` para SKUs y precios).

- **Espaciado:** Usa paddings amplios (`p-6`, `p-8`) para mantener una interfaz limpia y reducir la fatiga visual.

## 4. Reglas de Seguridad y Base de Datos (Inmutabilidad)

Cuando generes consultas SQL, configuraciones de Supabase o Server Actions, aplica estas restricciones:

- **Row Level Security (RLS):** Todo el acceso a datos debe estar protegido por RLS. Nunca exponer la clave `service_role` en el cliente.

- **El Ledger (`inventory_ledger`):** Esta tabla es estrictamente de inserción (INSERT-only). Nunca generes código que ejecute `UPDATE` o `DELETE` sobre esta tabla. Si hay un error humano en el inventario, se debe generar un movimiento compensatorio (ej. un ajuste negativo), nunca borrar el registro original.

- **Validación:** Utiliza Zod para validar todos los datos de entrada en las Server Actions antes de interactuar con Supabase.

## 5. Patrones de Código Requeridos

- **Server Components por defecto:** Utiliza Server Components para todas las vistas de lectura (Tablas de inventario, historiales).

- **Client Components mínimos:** Solo utiliza `'use client'` en los componentes más profundos del árbol que requieran interactividad pura (ej. botones de confirmación, modales, formularios de búsqueda).

- **Manejo de Errores:** Las Server Actions deben retornar objetos estandarizados: `{ success: boolean, data?: any, error?: string }`. La UI debe manejar los estados de error con Toasts discretos y profesionales.

## 6. Preparación para Escalabilidad (Lector de Códigos)

Todo formulario de creación de producto y esquema de base de datos debe incluir un campo `sku` de tipo string, indexado para búsquedas rápidas.

Los inputs de búsqueda en el POS (Punto de Venta/Salida) deben estar diseñados para hacer autofocus al cargar la página, de modo que estén listos para recibir el input de una pistola lectora sin necesidad de que el usuario haga clic.
