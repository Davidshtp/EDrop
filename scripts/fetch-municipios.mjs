import { writeFileSync } from "node:fs";

const COLOMBIA_DEPARTMENTS = [
  "Amazonas",
  "Antioquia",
  "Arauca",
  "Atlántico",
  "Bolívar",
  "Boyacá",
  "Caldas",
  "Caquetá",
  "Casanare",
  "Cauca",
  "Cesar",
  "Chocó",
  "Córdoba",
  "Cundinamarca",
  "Guainía",
  "Guaviare",
  "Huila",
  "La Guajira",
  "Magdalena",
  "Meta",
  "Nariño",
  "Norte de Santander",
  "Putumayo",
  "Quindío",
  "Risaralda",
  "San Andrés y Providencia",
  "Santander",
  "Sucre",
  "Tolima",
  "Valle del Cauca",
  "Vaupés",
  "Vichada",
  "Bogotá D.C.",
];

const API = "https://api-colombia.com/api/v1";

function normalize(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

async function getCities(departmentId) {
  const all = [];
  let page = 1;
  for (;;) {
    const response = await fetch(
      `${API}/Department/${departmentId}/Cities?page=${page}`,
    );
    if (!response.ok) throw new Error(`${response.status} dept ${departmentId}`);
    const payload = await response.json();
    const rows = Array.isArray(payload) ? payload : payload?.data ?? [];
    all.push(...rows);
    if (Array.isArray(payload)) break;
    const totalPages = payload?.metadata?.totalPages ?? 1;
    if (page >= totalPages) break;
    page += 1;
  }
  return all;
}

const departments = await getJson(`${API}/Department`);

const byNorm = new Map();
for (const department of departments) {
  byNorm.set(normalize(department.name), department);
}

const result = {};
const missing = [];

for (const name of COLOMBIA_DEPARTMENTS) {
  const department = byNorm.get(normalize(name));
  if (!department) {
    missing.push(name);
    result[name] = [];
    continue;
  }
  const cities = await getCities(department.id);
  result[name] = cities
    .map((m) => m.name)
    .sort((a, b) => a.localeCompare(b, "es"));
}

writeFileSync(
  new URL("../src/lib/municipalities.json", import.meta.url),
  JSON.stringify(result),
);

console.log("departments:", Object.keys(result).length);
console.log("missing:", missing);
console.log(
  "total municipalities:",
  Object.values(result).reduce((sum, list) => sum + list.length, 0),
);