export interface ProductGroup {
  id: string;
  name: string;
  shortName: string;
  count: number;
  color: string;
  accentBg: string;
  description: string;
}

export interface BrandItem {
  id: string;
  name: string;
  specialty: string;
  country: string;
}

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  presentation: string;
  groupId: string;
  brandId: string;
  inStock: boolean;
}

export const BRAND_COLORS = {
  teal: "#35A7B4",
  green: "#85AF3D",
  deepTeal: "#1A6B78",
  ink: "#0F2429",
} as const;

// 13 grupos de laboratorio con colores derivados de la paleta de marca (#35A7B4 y #85AF3D)
export const PRODUCT_GROUPS: ProductGroup[] = [
  {
    id: "quimica-clinica",
    name: "Química Clínica",
    shortName: "Química",
    count: 148,
    color: "#35A7B4",
    accentBg: "#E6F5F7",
    description: "Reactivos fotométricos, calibradores y controles para perfiles metabólicos.",
  },
  {
    id: "hematologia",
    name: "Hematología",
    shortName: "Hematología",
    count: 96,
    color: "#2B8A9C",
    accentBg: "#E3F2F5",
    description: "Diluyentes, lisantes, colorantes y controles para biometría hemática.",
  },
  {
    id: "inmunologia",
    name: "Inmunología y Serología",
    shortName: "Inmunología",
    count: 112,
    color: "#4EB5A3",
    accentBg: "#E7F7F4",
    description: "Pruebas rápidas, ELISA, quimioluminiscencia y paneles serológicos.",
  },
  {
    id: "microbiologia",
    name: "Microbiología",
    shortName: "Microbiología",
    count: 124,
    color: "#85AF3D",
    accentBg: "#EFF6E3",
    description: "Medios de cultivo deshidratados, placas preparadas y discos de sensibilidad.",
  },
  {
    id: "coagulacion",
    name: "Coagulación",
    shortName: "Coagulación",
    count: 58,
    color: "#2D7A8C",
    accentBg: "#E4F0F3",
    description: "Tromboplastina, APTT, fibrinógeno y plasmas control normal y patológico.",
  },
  {
    id: "uroanalisis",
    name: "Uroanálisis y Coprología",
    shortName: "Uroanálisis",
    count: 64,
    color: "#9EBC45",
    accentBg: "#F3F8E4",
    description: "Tiras reactivas multiparámetro, recolectores estériles y controles urinarios.",
  },
  {
    id: "biologia-molecular",
    name: "Biología Molecular",
    shortName: "Molecular",
    count: 88,
    color: "#1F96B5",
    accentBg: "#E2F4F9",
    description: "Kits de extracción de ácidos nucleicos, master mix PCR y consumibles libres de DNasa.",
  },
  {
    id: "toma-muestra",
    name: "Toma de Muestra",
    shortName: "Toma Muestra",
    count: 165,
    color: "#3BA88F",
    accentBg: "#E5F6F2",
    description: "Tubos al vacío con aditivos, agujas múltiples, lancetas y gradillas de transporte.",
  },
  {
    id: "material-vidrio",
    name: "Vidriería y Plástico",
    shortName: "Vidriería",
    count: 132,
    color: "#52B7C4",
    accentBg: "#E8F7F9",
    description: "Viales de borosilicato, micropipetas, puntas con filtro, matraces y criotubos.",
  },
  {
    id: "equipos-diagnostico",
    name: "Equipos de Diagnóstico",
    shortName: "Equipos",
    count: 42,
    color: "#256D7A",
    accentBg: "#E2EEF0",
    description: "Analizadores automatizados, centrífugas clínicas, microscopios e incubadoras.",
  },
  {
    id: "bioseguridad",
    name: "Bioseguridad y Desinfección",
    shortName: "Bioseguridad",
    count: 94,
    color: "#6FA34B",
    accentBg: "#ECF5E6",
    description: "Guantes de nitrilo, contenedores cortopunzantes y desinfectantes de grado clínico.",
  },
  {
    id: "banco-sangre",
    name: "Banco de Sangre",
    shortName: "Banco Sangre",
    count: 54,
    color: "#338C9E",
    accentBg: "#E4F2F5",
    description: "Antisueros tipificadores, tarjetas de gel, bolsas colectoras y reactivos Coombs.",
  },
  {
    id: "control-calidad",
    name: "Control de Calidad",
    shortName: "Calidad",
    count: 73,
    color: "#73B87A",
    accentBg: "#EAF6EB",
    description: "Sueros control de tercera opinión, estándares trazables y programas interlaboratorio.",
  },
];

// 19 marcas representadas
export const BRANDS: BrandItem[] = [
  { id: "bd", name: "BD Diagnostics", specialty: "Toma de muestra y microbiología", country: "EE. UU." },
  { id: "roche", name: "Roche Diagnostics", specialty: "Química clínica e inmunología", country: "Suiza" },
  { id: "siemens", name: "Siemens Healthineers", specialty: "Analizadores y reactivos", country: "Alemania" },
  { id: "abbott", name: "Abbott", specialty: "Inmunoensayo y diagnóstico rápido", country: "EE. UU." },
  { id: "biomerieux", name: "bioMérieux", specialty: "Microbiología clínica", country: "Francia" },
  { id: "mindray", name: "Mindray", specialty: "Hematología y química", country: "China" },
  { id: "beckman", name: "Beckman Coulter", specialty: "Automatización de laboratorio", country: "EE. UU." },
  { id: "sysmex", name: "Sysmex", specialty: "Hematología y uroanálisis", country: "Japón" },
  { id: "thermofisher", name: "Thermo Fisher", specialty: "Biología molecular y consumibles", country: "EE. UU." },
  { id: "eppendorf", name: "Eppendorf", specialty: "Manejo de líquidos y centrífugas", country: "Alemania" },
  { id: "greiner", name: "Greiner Bio-One", specialty: "Tubos Vacuette y plástico estéril", country: "Austria" },
  { id: "biorad", name: "Bio-Rad", specialty: "Control de calidad externo e interno", country: "EE. UU." },
  { id: "qiagen", name: "QIAGEN", specialty: "Extracción y PCR molecular", country: "Alemania" },
  { id: "horiba", name: "HORIBA Medical", specialty: "Hematología y química clínica", country: "Japón" },
  { id: "werfen", name: "Werfen", specialty: "Hemostasia y cuidados críticos", country: "España" },
  { id: "ortho", name: "QuidelOrtho", specialty: "Banco de sangre y química seca", country: "EE. UU." },
  { id: "sarstedt", name: "Sarstedt", specialty: "Preanalítica y criopreservación", country: "Alemania" },
  { id: "merck", name: "Merck Millipore", specialty: "Medios de cultivo y agua grado reactivo", country: "Alemania" },
  { id: "wiener", name: "Wiener lab.", specialty: "Reactivos diagnósticos clínicos", country: "Argentina" },
];

export const SITE_STATS = {
  totalProducts: PRODUCT_GROUPS.reduce((sum, group) => sum + group.count, 0),
  totalBrands: BRANDS.length,
  totalGroups: PRODUCT_GROUPS.length,
  scheduleLabel: "Lun – Sáb · 7:30 a 18:00",
  scheduleHours: 10.5,
  whatsappNumber: "59170000000",
};

// Catálogo curado cubriendo los 13 grupos y las 19 marcas
export const CATALOG_PRODUCTS: CatalogProduct[] = [
  { id: "p-01", sku: "PRO-QC-101", name: "Reactivo Glucosa Oxidasa Enzimática", presentation: "Kit 4 × 100 mL", groupId: "quimica-clinica", brandId: "wiener", inStock: true },
  { id: "p-02", sku: "PRO-QC-102", name: "Perfil Lipídico Colesterol Total HDL/LDL", presentation: "Kit 2 × 50 mL", groupId: "quimica-clinica", brandId: "roche", inStock: true },
  { id: "p-03", sku: "PRO-QC-103", name: "Transaminasas AST/ALT Cinética UV", presentation: "Kit 4 × 60 mL", groupId: "quimica-clinica", brandId: "siemens", inStock: true },
  { id: "p-04", sku: "PRO-HM-201", name: "Diluyente Isotónico 5 Diferenciales", presentation: "Bidón 20 L", groupId: "hematologia", brandId: "mindray", inStock: true },
  { id: "p-05", sku: "PRO-HM-202", name: "Reactivo Lisante Libre de Cianuro", presentation: "Frasco 500 mL", groupId: "hematologia", brandId: "sysmex", inStock: true },
  { id: "p-06", sku: "PRO-HM-203", name: "Control Hematológico Tri-Nivel", presentation: "Set 3 × 3 mL", groupId: "hematologia", brandId: "horiba", inStock: true },
  { id: "p-07", sku: "PRO-IN-301", name: "Panel Tiroideo TSH Ultrasensible CLIA", presentation: "Cartucho 100 det.", groupId: "inmunologia", brandId: "abbott", inStock: true },
  { id: "p-08", sku: "PRO-IN-302", name: "Prueba Rápida Dengue NS1/IgM/IgG", presentation: "Caja × 25 casetes", groupId: "inmunologia", brandId: "abbott", inStock: true },
  { id: "p-09", sku: "PRO-IN-303", name: "Proteína C Reactiva Turbidimétrica", presentation: "Kit 60 mL + Calibrador", groupId: "inmunologia", brandId: "beckman", inStock: true },
  { id: "p-10", sku: "PRO-MC-401", name: "Agar Sangre Base Columbia Deshidratado", presentation: "Frasco 500 g", groupId: "microbiologia", brandId: "merck", inStock: true },
  { id: "p-11", sku: "PRO-MC-402", name: "Tarjetas Identificación Bacteriana GN/GP", presentation: "Caja × 20 tarjetas", groupId: "microbiologia", brandId: "biomerieux", inStock: true },
  { id: "p-12", sku: "PRO-MC-403", name: "Frascos Hemocultivo Aeróbico Plus", presentation: "Caja × 50 frascos", groupId: "microbiologia", brandId: "bd", inStock: true },
  { id: "p-13", sku: "PRO-CG-501", name: "Tromboplastina Cálcica PT ISI 1.0", presentation: "Kit 10 × 4 mL", groupId: "coagulacion", brandId: "werfen", inStock: true },
  { id: "p-14", sku: "PRO-CG-502", name: "Reactivo APTT Líquido + CaCl2", presentation: "Kit 5 × 4 mL", groupId: "coagulacion", brandId: "siemens", inStock: true },
  { id: "p-15", sku: "PRO-UR-601", name: "Tiras Reactivas Orina 11 Parámetros", presentation: "Frasco × 100 tiras", groupId: "uroanalisis", brandId: "sysmex", inStock: true },
  { id: "p-16", sku: "PRO-UR-602", name: "Recolector de Orina Estéril con Tapa Rosca", presentation: "Bolsa × 100 u.", groupId: "uroanalisis", brandId: "sarstedt", inStock: true },
  { id: "p-17", sku: "PRO-BM-701", name: "Kit Extracción ADN/ARN Viral en Columna", presentation: "Kit 50 preps", groupId: "biologia-molecular", brandId: "qiagen", inStock: true },
  { id: "p-18", sku: "PRO-BM-702", name: "Master Mix qPCR Universal SYBR", presentation: "Vial 5 mL (500 rxn)", groupId: "biologia-molecular", brandId: "thermofisher", inStock: true },
  { id: "p-19", sku: "PRO-TM-801", name: "Tubos al Vacío EDTA K3 4 mL Tapa Lila", presentation: "Gradilla × 100 u.", groupId: "toma-muestra", brandId: "bd", inStock: true },
  { id: "p-20", sku: "PRO-TM-802", name: "Tubos Vacuette con Gel Separador 5 mL", presentation: "Gradilla × 100 u.", groupId: "toma-muestra", brandId: "greiner", inStock: true },
  { id: "p-21", sku: "PRO-TM-803", name: "Aguja Múltiple 21G con Cámara Flash", presentation: "Caja × 100 u.", groupId: "toma-muestra", brandId: "bd", inStock: true },
  { id: "p-22", sku: "PRO-VD-901", name: "Vial Borosilicato 10 mL con Crimp y Tapón", presentation: "Caja × 100 viales", groupId: "material-vidrio", brandId: "thermofisher", inStock: true },
  { id: "p-23", sku: "PRO-VD-902", name: "Micropipeta Volumen Variable 10–100 µL", presentation: "Unidad certificada", groupId: "material-vidrio", brandId: "eppendorf", inStock: true },
  { id: "p-24", sku: "PRO-VD-903", name: "Puntas con Filtro Estériles 200 µL", presentation: "Rack × 960 puntas", groupId: "material-vidrio", brandId: "sarstedt", inStock: true },
  { id: "p-25", sku: "PRO-EQ-1001", name: "Centrífuga Clínica Digital 12 Plazas", presentation: "Equipo 4000 RPM", groupId: "equipos-diagnostico", brandId: "eppendorf", inStock: true },
  { id: "p-26", sku: "PRO-EQ-1002", name: "Analizador Hematológico 5 Partes Compacto", presentation: "Equipo + Instalación", groupId: "equipos-diagnostico", brandId: "mindray", inStock: true },
  { id: "p-27", sku: "PRO-BS-1101", name: "Guantes de Nitrilo sin Polvo Grado Lab", presentation: "Caja × 100 u. (M)", groupId: "bioseguridad", brandId: "greiner", inStock: true },
  { id: "p-28", sku: "PRO-BS-1102", name: "Contenedor Cortopunzante Bioseguridad 5 L", presentation: "Pack × 10 u.", groupId: "bioseguridad", brandId: "sarstedt", inStock: true },
  { id: "p-29", sku: "PRO-BS-1201", name: "Antisuero Monoclonal Anti-A / Anti-B / Anti-D", presentation: "Set 3 × 10 mL", groupId: "banco-sangre", brandId: "ortho", inStock: true },
  { id: "p-30", sku: "PRO-BS-1202", name: "Tarjetas de Gel Coombs Poliespecífico", presentation: "Caja × 48 tarjetas", groupId: "banco-sangre", brandId: "biorad", inStock: true },
  { id: "p-31", sku: "PRO-CC-1301", name: "Suero Control Química Nivel 1 y 2", presentation: "Kit 6 × 5 mL", groupId: "control-calidad", brandId: "biorad", inStock: true },
  { id: "p-32", sku: "PRO-CC-1302", name: "Calibrador Multianalito Trazable NIST", presentation: "Caja 5 × 3 mL", groupId: "control-calidad", brandId: "roche", inStock: true },
];

export const GROUP_BY_ID: Record<string, ProductGroup> = Object.fromEntries(
  PRODUCT_GROUPS.map((g) => [g.id, g])
);

export const BRAND_BY_ID: Record<string, BrandItem> = Object.fromEntries(
  BRANDS.map((b) => [b.id, b])
);
