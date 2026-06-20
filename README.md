# Aurea | Gestor de Inventario de Joyería de Alta Gama

Aurea es un sistema transaccional robusto y elegante diseñado específicamente para la gestión de inventario y el control de caja en joyerías de alta gama. Su interfaz gráfica adopta una filosofía visual de **lujo minimalista** (fondos blanco hueso/negro mate, tipografía serif de alta gama y acentos dorados discretos), optimizada para su uso cómodo y rápido en pantallas táctiles y dispositivos móviles.

---

## Características Principales

*   **Diseño de Lujo Responsivo:** Interfaz sobria, fluida y elegante con soporte completo para modo claro y oscuro, con óptimo contraste cromático.
*   **Buscador Inteligente para Escáner:** Input de búsqueda en caja optimizado con autofocus permanente para recibir de forma instantánea el código de barras/SKU de una pistola lectora.
*   **Gestor Multi-Tallas (Mayoreo):** Carga masiva de variantes de joyas por tallas (ej. anillos de distintas medidas) autogenerando SKUs estructurados automáticamente.
*   **Historial Ledger Inmutable:** Libro mayor de transacciones donde las entradas, salidas y ventas son de **solo inserción (INSERT-only)**. No se permiten modificaciones ni eliminaciones, garantizando la consistencia y auditabilidad total del inventario de alto valor.
*   **Control de Accesos por Roles (RBAC):**
    *   **Dueña / Administradora:** Acceso total (CRUD de joyas, creación de categorías y metales, visor completo del historial y estadísticas de negocio).
    *   **Vendedor/a:** Acceso restringido (solo lectura del inventario y registro de ventas a través de la interfaz de caja).
*   **Keep-Alive Automatizado:** Endpoint autónomo de keep-alive enlazado a crons de Vercel para prevenir que la base de datos de Supabase sea pausada por inactividad.
*   **Optimización de Latencia:** Caché de request síncrono en Server Components y ejecución en lote paralela (`Promise.all`) para transiciones de página instantáneas.

---

## Stack Tecnológico

*   **Frontend:** Next.js (App Router, Server Actions)
*   **Lenguaje:** TypeScript (Tipado estricto)
*   **Estilos:** TailwindCSS v4
*   **Base de Datos y Autenticación:** Supabase (PostgreSQL, Row Level Security)
*   **Despliegue:** Vercel

---

## Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:
*   [Node.js](https://nodejs.org/) (versión 18 o superior recomendada)
*   Una cuenta de [Supabase](https://supabase.com/) con un proyecto creado.

---

## Configuración del Proyecto

### 1. Variables de Entorno

Copia el archivo de plantilla `.env.local.example` y renombralo a `.env.local` en la raíz del proyecto:

```bash
cp .env.local.example .env.local
```

Abre `.env.local` y edita las siguientes variables con las credenciales de tu proyecto de Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

### 2. Base de Datos en Supabase

Accede al panel de tu proyecto en Supabase, ve al **SQL Editor** y ejecuta todo el código de migración estructurado que se encuentra en:

[supabase/migrations/schema.sql](supabase/migrations/schema.sql)

Este script creará:
1.  Las tablas del sistema (`users`, `categories`, `materials`, `products`, `inventory_ledger`).
2.  Los triggers automáticos que vinculan el registro de auth de Supabase con los perfiles públicos y sincronizan en tiempo real el stock actual de las joyas a partir de las transacciones insertadas en el ledger.
3.  Las políticas estrictas de **Row Level Security (RLS)** que protegen los accesos de vendedores y dueños.
4.  Los índices optimizados sobre SKUs, llaves foráneas y marcas de tiempo de las transacciones para asegurar una latencia mínima.

---

## Ejecución en Local

Instala las dependencias y arranca el servidor de desarrollo:

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador para ver la aplicación funcionando.

### Usuarios de Prueba
Al ejecutar las migraciones en tu proyecto de Supabase y registrar usuarios a través de Supabase Auth:
*   Los usuarios con el metadato `role` igual a `"owner"` tendrán acceso de dueños.
*   Los usuarios con el metadato `role` igual a `"seller"` (valor por defecto) tendrán acceso restringido de vendedor/a.

---

## Compilación y Despliegue en Producción

Para compilar y verificar que no existen errores en el tipado ni fallos de hidratación en Next.js:

```bash
npm run build
```

El proyecto está optimizado y listo para ser enlazado de forma directa a **Vercel** mediante Git para un despliegue automático.
