import { cacheLife } from "next/cache";
import { neon } from "@neondatabase/serverless";

export interface NeonProductType {
  id: string;
  name: string;
  count: number;
  color: string;
  catalogHref: string;
}

export interface NeonBrandSummary {
  id: string;
  name: string;
  count: number;
  catalogHref: string;
}

export interface NeonQuoteProduct {
  id: string;
  name: string;
  categoryName: string;
  areaId: "reactivos" | "elisa" | "rapidas" | "equipos";
  color: string;
}

export interface HeroCatalogStats {
  totalProducts: number;
  totalProductTypes: number;
  totalBrands: number;
  productTypes: NeonProductType[];
  brands: NeonBrandSummary[];
  quoteProducts: NeonQuoteProduct[];
}

interface ProductDbRow {
  id: string;
  description: string;
  cat_name: string;
  cat_norm: string;
}

interface CategoryCountRow {
  name: string;
  normalizedName: string;
  prod_count: number;
}

// Metadatos visuales y enlaces para cada tipo puro de la tabla Category
const PURE_TYPE_META: Record<
  string,
  { id: string; label: string; color: string; catalogHref: string }
> = {
  "prueba metodo elisa": {
    id: "prueba-metodo-elisa",
    label: "Pruebas método ELISA",
    color: "#4EB5A3",
    catalogHref: "/catalogo?tipo=pruebas-elisa",
  },
  liquidos: {
    id: "liquidos",
    label: "Líquidos",
    color: "#1F96B5",
    catalogHref: "/catalogo?q=liquidos",
  },
  "instrumental de laboratorio": {
    id: "instrumental-de-laboratorio",
    label: "Instrumental de laboratorio",
    color: "#2B8A9C",
    catalogHref: "/catalogo?tipo=descartables",
  },
  equipos: {
    id: "equipos",
    label: "Equipos",
    color: "#256D7A",
    catalogHref: "/catalogo?tipo=equipos",
  },
  descartable: {
    id: "descartable",
    label: "Descartable",
    color: "#3BA88F",
    catalogHref: "/catalogo?tipo=descartables",
  },
  "prueba especiales elisa": {
    id: "prueba-especiales-elisa",
    label: "Pruebas especiales ELISA",
    color: "#52B7C4",
    catalogHref: "/catalogo?tipo=pruebas-elisa",
  },
  pipetas: {
    id: "pipetas",
    label: "Pipetas",
    color: "#338C9E",
    catalogHref: "/catalogo?q=pipeta",
  },
  "reactivo hematologia": {
    id: "reactivo-hematologia",
    label: "Reactivos de hematología",
    color: "#2D7A8C",
    catalogHref: "/catalogo?grupo=hematologia",
  },
  agares: {
    id: "agares",
    label: "Agares",
    color: "#9EBC45",
    catalogHref: "/catalogo?grupo=microbiologia",
  },
  "tiras de orina": {
    id: "tiras-de-orina",
    label: "Tiras de orina",
    color: "#73B87A",
    catalogHref: "/catalogo?grupo=uroanalisis",
  },
};

const ACRONYM_BRANDS = new Set(["rjl", "idg"]);

const BRAND_LABEL_OVERRIDES: Record<string, string> = {
  biotecnica: "Biotécnica",
  "prueba veterinaria biotecnica": "Biotécnica Vet",
  "prueba rapida evancare": "Evancare",
  "prueba rapida de egens": "Egens",
  "prueba rapida atrom": "Atrom",
  "wiener lab": "Wiener Lab",
  "analisa gold": "Analisa Gold",
};

function toSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatBrandLabel(normalizedName: string): string {
  if (BRAND_LABEL_OVERRIDES[normalizedName]) {
    return BRAND_LABEL_OVERRIDES[normalizedName];
  }
  const cleaned = normalizedName
    .replace(/^prueba rapida de\s+/i, "")
    .replace(/^prueba rapida\s+/i, "")
    .replace(/^prueba veterinaria\s+/i, "")
    .trim();

  if (ACRONYM_BRANDS.has(cleaned)) {
    return cleaned.toUpperCase();
  }

  return cleaned
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function deriveCatalogBreakdown(rows: CategoryCountRow[]): {
  productTypes: NeonProductType[];
  brands: NeonBrandSummary[];
} {
  const productTypes: NeonProductType[] = [];
  const brands: NeonBrandSummary[] = [];

  let quickTestsCount = 0;
  let vetTestsCount = 0;
  let brandReagentsCount = 0;

  for (const row of rows) {
    const normalized = row.normalizedName.trim().toLowerCase();
    const count = Number(row.prod_count ?? 0);
    if (!normalized) continue;

    const pureMeta = PURE_TYPE_META[normalized];
    if (pureMeta) {
      productTypes.push({
        id: pureMeta.id,
        name: pureMeta.label,
        count,
        color: pureMeta.color,
        catalogHref: pureMeta.catalogHref,
      });
      continue;
    }

    const brandLabel = formatBrandLabel(normalized);
    brands.push({
      id: toSlug(normalized),
      name: brandLabel,
      count,
      catalogHref: `/catalogo?q=${encodeURIComponent(brandLabel)}`,
    });

    if (normalized.startsWith("prueba rapida")) {
      quickTestsCount += count;
      continue;
    }

    if (normalized.startsWith("prueba veterinaria")) {
      vetTestsCount += count;
      continue;
    }

    brandReagentsCount += count;
  }

  if (brandReagentsCount > 0) {
    productTypes.push({
      id: "reactivos-por-marca",
      name: "Reactivos por marca",
      count: brandReagentsCount,
      color: "#35A7B4",
      catalogHref: "/catalogo?tipo=reactivos",
    });
  }

  if (quickTestsCount > 0) {
    productTypes.push({
      id: "pruebas-rapidas",
      name: "Pruebas rápidas",
      count: quickTestsCount,
      color: "#85AF3D",
      catalogHref: "/catalogo?tipo=pruebas-rapidas",
    });
  }

  if (vetTestsCount > 0) {
    productTypes.push({
      id: "pruebas-veterinarias",
      name: "Pruebas veterinarias",
      count: vetTestsCount,
      color: "#6FA34B",
      catalogHref: "/catalogo?q=veterinaria",
    });
  }

  productTypes.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
  brands.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));

  return { productTypes, brands };
}

function classifyProductArea(normalizedCategory: string): {
  areaId: NeonQuoteProduct["areaId"];
  color: string;
} {
  if (
    normalizedCategory === "prueba metodo elisa" ||
    normalizedCategory === "prueba especiales elisa"
  ) {
    return { areaId: "elisa", color: "#0D7C6B" };
  }
  if (
    normalizedCategory.startsWith("prueba rapida") ||
    normalizedCategory.startsWith("prueba veterinaria")
  ) {
    return { areaId: "rapidas", color: "#5F8E24" };
  }
  if (
    normalizedCategory === "liquidos" ||
    normalizedCategory === "instrumental de laboratorio" ||
    normalizedCategory === "equipos" ||
    normalizedCategory === "descartable" ||
    normalizedCategory === "pipetas" ||
    normalizedCategory === "agares" ||
    normalizedCategory === "tiras de orina"
  ) {
    return { areaId: "equipos", color: "#125E75" };
  }
  return { areaId: "reactivos", color: "#0E6C7A" };
}

function formatCategoryBadge(normalizedCategory: string, rawName: string): string {
  const pure = PURE_TYPE_META[normalizedCategory];
  if (pure) return pure.label;
  if (normalizedCategory) return formatBrandLabel(normalizedCategory);
  return rawName;
}

// Consulta server-side cacheada con totales, tipos, marcas y catálogo real desde Neon
export async function getHeroCatalogStats(): Promise<HeroCatalogStats> {
  "use cache";
  cacheLife("minutes");

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL no está configurada para consultar Neon.");
  }

  const sql = neon(databaseUrl);

  const [productRows, categoryRows, catalogRows] = await Promise.all([
    sql`SELECT COUNT(*)::int AS active_products FROM "Product" WHERE "isActive" = true`,
    sql`
      SELECT c.name, c."normalizedName", COUNT(p.id)::int AS prod_count
      FROM "Category" c
      LEFT JOIN "Product" p ON p."categoryId" = c.id AND p."isActive" = true
      WHERE c."isActive" = true
      GROUP BY c.id, c.name, c."normalizedName"
      ORDER BY prod_count DESC, c.name ASC
    `,
    sql`
      SELECT p.id, p.description, c.name AS cat_name, c."normalizedName" AS cat_norm
      FROM "Product" p
      LEFT JOIN "Category" c ON p."categoryId" = c.id
      WHERE p."isActive" = true
      ORDER BY p.description ASC
    `,
  ]);

  const totalProducts = Number(productRows[0]?.active_products ?? 0);
  const typedRows: CategoryCountRow[] = categoryRows.map((row) => ({
    name: String(row.name ?? ""),
    normalizedName: String(row.normalizedName ?? ""),
    prod_count: Number(row.prod_count ?? 0),
  }));

  const quoteProducts: NeonQuoteProduct[] = (catalogRows as ProductDbRow[]).map((row) => {
    const normalized = String(row.cat_norm ?? "").trim().toLowerCase();
    const rawCat = String(row.cat_name ?? "");
    const { areaId, color } = classifyProductArea(normalized);
    return {
      id: String(row.id),
      name: String(row.description ?? "").trim(),
      categoryName: formatCategoryBadge(normalized, rawCat),
      areaId,
      color,
    };
  });

  const { productTypes, brands } = deriveCatalogBreakdown(typedRows);

  return {
    totalProducts,
    totalProductTypes: productTypes.length,
    totalBrands: brands.length,
    productTypes,
    brands,
    quoteProducts,
  };
}
