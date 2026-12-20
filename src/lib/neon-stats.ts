import { cacheLife } from "next/cache";
import { neon } from "@neondatabase/serverless";

export interface HeroCatalogStats {
  totalProducts: number;
  totalProductTypes: number;
  totalBrands: number;
}

// Categorías de la tabla Category que representan tipos puros sin nombre de marca
const PURE_TYPE_CATEGORIES = new Set([
  "agares",
  "descartable",
  "equipos",
  "instrumental de laboratorio",
  "liquidos",
  "pipetas",
  "prueba especiales elisa",
  "prueba metodo elisa",
  "reactivo hematologia",
  "tiras de orina",
]);

function deriveCountsFromCategories(normalizedNames: string[]): {
  totalProductTypes: number;
  totalBrands: number;
} {
  let hasQuickTest = false;
  let hasVetTest = false;
  let hasBrandReagents = false;
  const types = new Set<string>();
  const brands = new Set<string>();

  for (const raw of normalizedNames) {
    const name = raw.trim().toLowerCase();
    if (!name) continue;

    if (PURE_TYPE_CATEGORIES.has(name)) {
      types.add(name);
      continue;
    }

    // Categorías combinadas de tipo + marca (ej. "prueba rapida evancare")
    if (name.startsWith("prueba rapida")) {
      hasQuickTest = true;
      brands.add(name);
      continue;
    }

    if (name.startsWith("prueba veterinaria")) {
      hasVetTest = true;
      brands.add(name);
      continue;
    }

    // Categorías organizadas directamente por marca de reactivos
    hasBrandReagents = true;
    brands.add(name);
  }

  if (hasQuickTest) types.add("__pruebas_rapidas");
  if (hasVetTest) types.add("__pruebas_veterinarias");
  if (hasBrandReagents) types.add("__reactivos_por_marca");

  return {
    totalProductTypes: types.size,
    totalBrands: brands.size,
  };
}

// Consulta server-side cacheada de las cifras reales desde Neon
export async function getHeroCatalogStats(): Promise<HeroCatalogStats> {
  "use cache";
  cacheLife("minutes");

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL no está configurada para consultar Neon.");
  }

  const sql = neon(databaseUrl);

  const [productRows, categoryRows] = await Promise.all([
    sql`SELECT COUNT(*)::int AS active_products FROM "Product" WHERE "isActive" = true`,
    sql`SELECT "normalizedName" FROM "Category" WHERE "isActive" = true`,
  ]);

  const totalProducts = Number(productRows[0]?.active_products ?? 0);
  const normalizedNames = categoryRows.map((row) => String(row.normalizedName ?? ""));
  const { totalProductTypes, totalBrands } = deriveCountsFromCategories(normalizedNames);

  return {
    totalProducts,
    totalProductTypes,
    totalBrands,
  };
}
