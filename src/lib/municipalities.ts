import data from "./municipalities.json";

export const MUNICIPALITIES_BY_DEPARTMENT = data as Record<string, string[]>;

export function municipalitiesFor(department: string): string[] {
  return MUNICIPALITIES_BY_DEPARTMENT[department] ?? [];
}