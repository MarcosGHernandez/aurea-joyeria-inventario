-- 1. Crear enumeraciones y tipos
CREATE TYPE public.user_role AS ENUM ('owner', 'seller');
CREATE TYPE public.movement_type AS ENUM ('ingreso', 'venta', 'ajuste');

-- 2. Crear tabla de usuarios (perfiles vinculados a auth.users)
CREATE TABLE public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    name TEXT NOT NULL,
    role public.user_role NOT NULL DEFAULT 'seller',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS en public.users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 3. Crear función auxiliar para obtener el rol del usuario autenticado
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- Políticas de RLS para public.users
CREATE POLICY "Permitir lectura de perfiles a todos los autenticados"
ON public.users FOR SELECT TO authenticated USING (true);

CREATE POLICY "Permitir actualizar perfil propio"
ON public.users FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Permitir control total a dueños"
ON public.users FOR ALL TO authenticated USING (public.get_my_role() = 'owner');

-- 4. Crear tabla de categorías
CREATE TABLE public.categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS en public.categories
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para public.categories
CREATE POLICY "Permitir lectura de categorías a todos los autenticados"
ON public.categories FOR SELECT TO authenticated USING (true);

CREATE POLICY "Permitir gestión de categorías a dueños"
ON public.categories FOR ALL TO authenticated USING (public.get_my_role() = 'owner');

-- 5. Crear tabla de materiales
CREATE TABLE public.materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    purity TEXT NOT NULL, -- quilataje / pureza (ej. "24K", "925", "Baño de oro")
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS en public.materials
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para public.materials
CREATE POLICY "Permitir lectura de materiales a todos los autenticados"
ON public.materials FOR SELECT TO authenticated USING (true);

CREATE POLICY "Permitir gestión de materiales a dueños"
ON public.materials FOR ALL TO authenticated USING (public.get_my_role() = 'owner');

-- 6. Crear tabla de productos
CREATE TABLE public.products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sku TEXT NOT NULL UNIQUE, -- Código de barras / SKU indexado
    name TEXT NOT NULL,
    category_id UUID REFERENCES public.categories(id) ON DELETE RESTRICT NOT NULL,
    material_id UUID REFERENCES public.materials(id) ON DELETE RESTRICT NOT NULL,
    weight NUMERIC(10,2) NOT NULL CHECK (weight >= 0), -- peso en gramos
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0), -- precio en MXN
    size TEXT, -- Talla/Medida (ej: "6", "CH", "45cm")
    stock_actual INT NOT NULL DEFAULT 0 CHECK (stock_actual >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Crear índices de búsqueda rápida
CREATE INDEX idx_products_sku ON public.products(sku);
CREATE INDEX idx_products_name ON public.products(name);

-- Habilitar RLS en public.products
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para public.products
CREATE POLICY "Permitir lectura de productos a todos los autenticados"
ON public.products FOR SELECT TO authenticated USING (true);

CREATE POLICY "Permitir CRUD completo a dueños"
ON public.products FOR ALL TO authenticated USING (public.get_my_role() = 'owner');

CREATE POLICY "Permitir actualización de stock a vendedores en transacciones"
ON public.products FOR UPDATE TO authenticated USING (public.get_my_role() = 'seller');

-- 7. Crear tabla de historial/ledger de inventario (INSERT-only)
CREATE TABLE public.inventory_ledger (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id UUID REFERENCES public.products(id) ON DELETE RESTRICT NOT NULL,
    user_id UUID REFERENCES public.users(id) ON DELETE RESTRICT NOT NULL,
    tipo_movimiento public.movement_type NOT NULL,
    cantidad INT NOT NULL CHECK (cantidad > 0 OR (tipo_movimiento = 'ajuste' AND cantidad <> 0)),
    fecha_timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    notas TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS en public.inventory_ledger
ALTER TABLE public.inventory_ledger ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para public.inventory_ledger (únicamente SELECT e INSERT, no UPDATE ni DELETE para garantizar inmutabilidad)
CREATE POLICY "Permitir lectura de ledger a todos los autenticados"
ON public.inventory_ledger FOR SELECT TO authenticated USING (true);

CREATE POLICY "Permitir inserción de ledger a todos los autenticados"
ON public.inventory_ledger FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 8. Trigger para sincronizar automáticamente el stock de productos tras movimientos del ledger
CREATE OR REPLACE FUNCTION public.process_ledger_entry()
RETURNS TRIGGER AS $$
BEGIN
    -- Validar tipo de movimiento y actualizar el stock correspondientemente
    IF NEW.tipo_movimiento = 'ingreso' THEN
        UPDATE public.products
        SET stock_actual = stock_actual + NEW.cantidad
        WHERE id = NEW.product_id;
    ELSIF NEW.tipo_movimiento = 'venta' THEN
        -- Verificar si hay suficiente stock
        IF (SELECT stock_actual FROM public.products WHERE id = NEW.product_id) < NEW.cantidad THEN
            RAISE EXCEPTION 'Stock insuficiente para realizar la venta del producto.';
        END IF;
        
        UPDATE public.products
        SET stock_actual = stock_actual - NEW.cantidad
        WHERE id = NEW.product_id;
    ELSIF NEW.tipo_movimiento = 'ajuste' THEN
        -- El ajuste puede ser positivo o negativo
        IF (SELECT stock_actual FROM public.products WHERE id = NEW.product_id) + NEW.cantidad < 0 THEN
            RAISE EXCEPTION 'El ajuste resultaría en un stock negativo, operación no permitida.';
        END IF;
        
        UPDATE public.products
        SET stock_actual = stock_actual + NEW.cantidad
        WHERE id = NEW.product_id;
    ELSE
        RAISE EXCEPTION 'Tipo de movimiento no válido.';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_after_ledger_insert
AFTER INSERT ON public.inventory_ledger
FOR EACH ROW
EXECUTE FUNCTION public.process_ledger_entry();

-- 9. Trigger para sincronización automática de nuevos usuarios de auth.users a public.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
        COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'seller'::public.user_role)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 10. Índices adicionales para optimizar uniones (joins) y consultas de catálogo
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_material_id ON public.products(material_id);

-- Índices para optimizar el Ledger (historial de inventario)
CREATE INDEX IF NOT EXISTS idx_ledger_fecha ON public.inventory_ledger(fecha_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_product_id ON public.inventory_ledger(product_id);
