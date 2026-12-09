import type { ProductImage } from "@/lib/types";

// Add files under public/jabon-kojic-s10/ and reference them as /jabon-kojic-s10/file.jpg.
// Leave empty until the additional product and result photos are supplied.
export const localGallery: ProductImage[] = [];
export const comboPhotos: Partial<Record<number, ProductImage>> = {};
export const results: { zone: string; before: ProductImage; after: ProductImage; day: 14 | 36 }[] = [];
