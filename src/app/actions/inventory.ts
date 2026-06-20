"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { cache } from "react";

// Schemas de validación
const categorySchema = z.object({
  name: z.string().min(1, "El nombre de la categoría es requerido"),
  description: z.string().optional(),
});

const materialSchema = z.object({
  name: z.string().min(1, "El nombre del material es requerido"),
  purity: z.string().min(1, "La pureza/quilataje es requerida"),
});

const productSchema = z.object({
  sku: z.string().min(1, "El SKU/Código es requerido"),
  name: z.string().min(1, "El nombre del producto es requerido"),
  category_id: z.string().uuid("Categoría no válida"),
  material_id: z.string().uuid("Material no válido"),
  weight: z.number().min(0, "El peso no puede ser negativo"),
  price: z.number().min(0, "El precio no puede ser negativo"),
  size: z.string().optional().nullable(),
  initial_stock: z.number().int().min(0, "El stock inicial no puede ser negativo").default(0),
});

const ledgerSchema = z.object({
  product_id: z.string().uuid("ID de producto no válido"),
  tipo_movimiento: z.enum(["ingreso", "venta", "ajuste"]),
  cantidad: z.number().int("La cantidad debe ser entera").refine(
    (val) => val !== 0,
    { message: "La cantidad no puede ser cero" }
  ),
  notas: z.string().optional(),
});

// Helper para validar rol de dueño
async function verifyOwner(supabase: any) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "owner") {
    throw new Error("Acción no autorizada. Requiere rol de Dueño.");
  }
  return user.id;
}

// Helper para obtener el usuario autenticado actual
async function verifyUser(supabase: any) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");
  return user.id;
}

/**
 * Obtener perfil del usuario actual (memoizado por request)
 */
export const getCurrentProfile = cache(async function getCurrentProfile() {
  try {
    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) return null;

    const { data } = await supabase
      .from("users")
      .select("id, name, role")
      .eq("id", user.id)
      .single();

    return data;
  } catch {
    return null;
  }
});

/**
 * Crear Categoría
 */
export async function createCategory(data: { name: string; description?: string }) {
  const validation = categorySchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    await verifyOwner(supabase);

    const { error } = await supabase
      .from("categories")
      .insert({
        name: validation.data.name,
        description: validation.data.description || null,
      });

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Ya existe una categoría con ese nombre." };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/inventory");
    revalidatePath("/dashboard/pos");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al crear la categoría" };
  }
}

/**
 * Eliminar Categoría
 */
export async function deleteCategory(id: string) {
  try {
    const supabase = await createClient();
    await verifyOwner(supabase);

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id);

    if (error) {
      if (error.code === "23503") {
        return { success: false, error: "No se puede eliminar la categoría porque hay productos asociados a ella." };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al eliminar la categoría" };
  }
}

/**
 * Crear Material
 */
export async function createMaterial(data: { name: string; purity: string }) {
  const validation = materialSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    await verifyOwner(supabase);

    const { error } = await supabase
      .from("materials")
      .insert({
        name: validation.data.name,
        purity: validation.data.purity,
      });

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Ya existe un material con ese nombre." };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/inventory");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al crear el material" };
  }
}

/**
 * Eliminar Material
 */
export async function deleteMaterial(id: string) {
  try {
    const supabase = await createClient();
    await verifyOwner(supabase);

    const { error } = await supabase
      .from("materials")
      .delete()
      .eq("id", id);

    if (error) {
      if (error.code === "23503") {
        return { success: false, error: "No se puede eliminar el material porque hay productos asociados a él." };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al eliminar el material" };
  }
}

/**
 * Crear Producto (con stock inicial registrado mediante el Ledger)
 */
export async function createProduct(data: {
  sku: string;
  name: string;
  category_id: string;
  material_id: string;
  weight: number;
  price: number;
  size?: string | null;
  initial_stock: number;
}) {
  const validation = productSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    const userId = await verifyOwner(supabase);

    // 1. Crear el producto con stock 0
    const { data: newProduct, error: productError } = await supabase
      .from("products")
      .insert({
        sku: validation.data.sku,
        name: validation.data.name,
        category_id: validation.data.category_id,
        material_id: validation.data.material_id,
        weight: validation.data.weight,
        price: validation.data.price,
        size: validation.data.size || null,
        stock_actual: 0, // Inicia en cero por integridad
      })
      .select()
      .single();

    if (productError) {
      if (productError.code === "23505") {
        return { success: false, error: "Ya existe un producto con este SKU." };
      }
      return { success: false, error: productError.message };
    }

    // 2. Si el stock inicial es mayor que 0, insertar entrada en el Ledger
    if (validation.data.initial_stock > 0) {
      const { error: ledgerError } = await supabase
        .from("inventory_ledger")
        .insert({
          product_id: newProduct.id,
          user_id: userId,
          tipo_movimiento: "ingreso",
          cantidad: validation.data.initial_stock,
          notas: "Carga inicial de stock al crear producto",
        });

      if (ledgerError) {
        // En un caso ideal se desharía el INSERT anterior, pero Postgres restringe la transacción.
        // Dado que estamos usando una acción que puede fallar, es mejor manejar el error informativamente.
        return {
          success: true,
          data: newProduct,
          error: "Producto creado, pero falló el registro del stock inicial en el ledger: " + ledgerError.message,
        };
      }
    }

    revalidatePath("/dashboard/inventory");
    revalidatePath("/dashboard/pos");
    return { success: true, data: newProduct };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al crear el producto" };
  }
}

/**
 * Editar detalles de un Producto (excluye stock_actual para proteger integridad)
 */
export async function editProduct(
  id: string,
  data: {
    sku: string;
    name: string;
    category_id: string;
    material_id: string;
    weight: number;
    price: number;
    size?: string | null;
  }
) {
  const editSchema = productSchema.omit({ initial_stock: true });
  const validation = editSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    await verifyOwner(supabase);

    const { error } = await supabase
      .from("products")
      .update({
        sku: validation.data.sku,
        name: validation.data.name,
        category_id: validation.data.category_id,
        material_id: validation.data.material_id,
        weight: validation.data.weight,
        price: validation.data.price,
        size: validation.data.size || null,
      })
      .eq("id", id);

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: "Ya existe otro producto con este SKU." };
      }
      return { success: false, error: error.message };
    }

    revalidatePath("/dashboard/inventory");
    revalidatePath("/dashboard/pos");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al editar el producto" };
  }
}

/**
 * Registrar Movimiento en el Ledger (Venta, Ingreso o Ajuste)
 */
export async function recordLedgerEntry(data: {
  product_id: string;
  tipo_movimiento: "ingreso" | "venta" | "ajuste";
  cantidad: number;
  notas?: string;
}) {
  const validation = ledgerSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    const userId = await verifyUser(supabase);

    // Si es ajuste, la cantidad puede ser negativa para decrementar stock, pero Zod valida cantidad != 0.
    // Para 'ingreso' y 'venta', la cantidad debe ser estrictamente positiva en el ledger.
    const { tipo_movimiento, cantidad, product_id, notas } = validation.data;
    
    if ((tipo_movimiento === "ingreso" || tipo_movimiento === "venta") && cantidad <= 0) {
      return { success: false, error: "La cantidad debe ser mayor que cero para ingresos y ventas." };
    }

    // Insertar en ledger. El trigger de la BD manejará la actualización en products.stock_actual
    // y lanzará excepciones en caso de stock insuficiente.
    const { error } = await supabase
      .from("inventory_ledger")
      .insert({
        product_id,
        user_id: userId,
        tipo_movimiento,
        cantidad,
        notas: notas || null,
      });

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/dashboard/inventory");
    revalidatePath("/dashboard/pos");
    revalidatePath("/dashboard/ledger");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al registrar la transacción" };
  }
}

/**
 * Buscar productos por SKU o nombre para el POS
 */
export async function searchProducts(query: string) {
  if (!query || query.trim() === "") {
    return { success: true, data: [] };
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        categories(name),
        materials(name, purity)
      `)
      .or(`sku.eq.${query.trim()},name.ilike.%${query.trim()}%,sku.ilike.%${query.trim()}%`)
      .limit(10);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al buscar productos" };
  }
}

// Schema de validación para registro por mayoreo (bulk)
const bulkProductSchema = z.object({
  name: z.string().min(1, "El nombre del producto es requerido"),
  category_id: z.string().uuid("Categoría no válida"),
  material_id: z.string().uuid("Material no válido"),
  weight: z.number().min(0, "El peso no puede ser negativo"),
  price: z.number().min(0, "El precio no puede ser negativo"),
  variants: z.array(z.object({
    sku: z.string().min(1, "El SKU es requerido"),
    size: z.string().min(1, "La talla es requerida"),
    initial_stock: z.number().int().min(0, "El stock inicial no puede ser negativo").default(0),
  })).min(1, "Debe agregar al menos una talla"),
});

/**
 * Crear múltiples variantes de producto en lote (Mayoreo con tallas)
 */
export async function createProductVariants(data: {
  name: string;
  category_id: string;
  material_id: string;
  weight: number;
  price: number;
  variants: Array<{
    sku: string;
    size: string;
    initial_stock: number;
  }>;
}) {
  const validation = bulkProductSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: validation.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    const userId = await verifyOwner(supabase);

    const createdProducts = [];
    const errors = [];

    // Registrar cada variante una por una en Supabase
    for (const variant of validation.data.variants) {
      const { data: newProduct, error: productError } = await supabase
        .from("products")
        .insert({
          sku: variant.sku,
          name: validation.data.name,
          category_id: validation.data.category_id,
          material_id: validation.data.material_id,
          weight: validation.data.weight,
          price: validation.data.price,
          size: variant.size,
          stock_actual: 0,
        })
        .select()
        .single();

      if (productError) {
        if (productError.code === "23505") {
          errors.push(`El SKU "${variant.sku}" ya está registrado.`);
        } else {
          errors.push(`Error en SKU "${variant.sku}": ${productError.message}`);
        }
        continue;
      }

      createdProducts.push(newProduct);

      // Si el stock inicial de esta variante es mayor a 0, registrar en el Ledger
      if (variant.initial_stock > 0) {
        const { error: ledgerError } = await supabase
          .from("inventory_ledger")
          .insert({
            product_id: newProduct.id,
            user_id: userId,
            tipo_movimiento: "ingreso",
            cantidad: variant.initial_stock,
            notas: `Carga inicial de stock al crear variante talla ${variant.size}`,
          });

        if (ledgerError) {
          errors.push(`Variante creada (SKU: ${variant.sku}), pero falló cargar stock inicial: ${ledgerError.message}`);
        }
      }
    }

    revalidatePath("/dashboard/inventory");
    revalidatePath("/dashboard/pos");

    if (errors.length > 0) {
      if (createdProducts.length === 0) {
        return { success: false, error: errors.join(" | ") };
      }
      return {
        success: true,
        error: `Se crearon algunas variantes, pero ocurrieron errores: ${errors.join(" | ")}`,
      };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || "Error al crear variantes de producto" };
  }
}

