import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const isCron = 
    request.headers.get("x-vercel-cron") === "1" || 
    request.headers.get("Authorization")?.startsWith("Bearer ");
  
  const isDev = process.env.NODE_ENV === "development";

  // En producción, restringir sólo a invocaciones cron de Vercel por seguridad
  if (!isCron && !isDev) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const supabase = await createClient();
    
    // Consulta mínima (limit 1) para despertar/mantener despierta la base de datos
    const { data, error } = await supabase
      .from("categories")
      .select("id")
      .limit(1);

    if (error) {
      console.error("Keep-Alive database error:", error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Database pinged successfully. Supabase kept alive.",
      timestamp: new Date().toISOString(),
      dataExists: data.length > 0
    });

  } catch (err: any) {
    console.error("Keep-Alive execution error:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
