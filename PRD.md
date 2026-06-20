# PRD: Gestor de Inventario Transaccional (Joyería)

## 1. Resumen Ejecutivo

El Gestor de Inventario es una plataforma web responsiva diseñada para una joyería local. Su propósito central es garantizar el control absoluto y libre de errores de un inventario de alto valor. El sistema ofrecerá categorización dinámica por materiales y tipos de piezas, implementando un libro mayor (ledger) inmutable para el registro de ventas y modificaciones de stock. Todo bajo una interfaz minimalista, lujosa y libre de fricciones, asegurando eficiencia operativa con costos de infraestructura cercanos a cero mediante herramientas open-source y serverless.

## 2. User Stories (MVP)

- **Como Dueño**, quiero crear, editar y eliminar categorías personalizadas (ej. anillos, collares) y materiales (ej. oro 24k, plata 925, baño de oro) para adaptar el catálogo a las variaciones de mi oferta.

- **Como Dueño**, quiero visualizar un historial inmutable (Log de Transacciones) de todas las entradas, salidas y ediciones de inventario, para auditar el flujo de mercancía y prevenir pérdidas.

- **Como Vendedor**, quiero buscar rápidamente un producto y registrar su salida (venta) mediante un flujo de 2 clics, para mantener el inventario actualizado sin descuidar la atención al cliente en mostrador.

- **Como Administrador del Sistema**, quiero un control de roles estricto (RBAC) donde el Vendedor solo pueda descontar stock, para garantizar que no haya alteraciones no autorizadas en la base de datos o en el historial.

- **Como Desarrollador/Dueño**, quiero que la estructura de la base de datos y la UI del producto tengan un campo predefinido (y oculto temporalmente) para un SKU/Código de barras, para conectar un lector óptico en el futuro sin necesidad de refactorizar el código.

## 3. Arquitectura Técnica

- **Frontend & Lógica de Negocio:** Next.js (App Router) alojado en Vercel. Las Server Actions de Next.js manejarán las transacciones de manera rápida sin necesidad de levantar un backend separado con FastAPI en esta fase.

- **Base de Datos & Backend:** Supabase (PostgreSQL).

### Diseño de Base de Datos (Tablas Core):

- **users:** ID, nombre, rol (owner, seller).
- **categories:** ID, nombre, descripción.
- **materials:** ID, nombre, quilataje/pureza.
- **products:** ID, SKU (preparado para lector de barras), nombre, category_id, material_id, peso (gramos), precio, stock_actual.
- **inventory_ledger (La tabla inmutable):** ID, product_id, user_id, tipo_movimiento (ingreso, venta, ajuste), cantidad, fecha_timestamp, notas.

## 4. Diseño y Estilo (Lujo Minimalista)

- **Filosofía Visual:** "Less is More". Absolutamente nada de estética "tech", cibernética o luces neón. El enfoque debe transmitir herencia, confianza y alta gama.

- **Paleta de Colores:** Monocromática profunda. Fondos en blanco hueso (#F9F9F9) o negro mate (#121212) para el dashboard, con textos en contraste alto. Acentos muy sutiles en dorado opaco o plata para botones de acción principal (CTAs).

- **Tipografía:** Fuentes serif elegantes para los encabezados (ej. Playfair Display o Merriweather) y fuentes sans-serif muy limpias para las tablas de datos y números (ej. Inter o Roboto).

- **Layout:** Un Sidebar colapsable muy discreto y un área de trabajo amplia dominada por tablas de datos con mucho espacio en blanco (padding) para evitar la fatiga visual.

## 5. Protocolos de Seguridad

- **Autenticación:** Supabase Auth (Email/Password).

- **Row Level Security (RLS) en Supabase:**
  - **Tabla products:** Vendedores solo tienen permisos de UPDATE (únicamente para reducir la columna stock_actual). Dueños tienen CRUD completo.
  - **Tabla inventory_ledger:** Nadie tiene permisos de UPDATE o DELETE. Es una tabla de solo inserción (INSERT) para ambos roles, garantizando la inmutabilidad de la auditoría.

- **Protección de Endpoints:** Middleware en Next.js para verificar la sesión activa y el rol del usuario antes de renderizar cualquier vista del panel de administración.