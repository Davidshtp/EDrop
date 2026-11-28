import type { Landing, Product, ProductVariant } from "@/lib/types";

export interface ProductHandoff {
  schemaVersion: "1.0";
  generatedAt: string;
  product: {
    id: string;
    name: string;
    slug: string;
    description: string;
    priceCop: number;
    compareAtPriceCop: number | null;
    images: { url: string; alt: string; publicId?: string }[];
    videos: { url: string; alt: string; publicId?: string }[];
    variants: ProductVariant[];
  };
  landing: {
    slug: string;
    published: boolean;
    route: string;
  };
  orderFields: string[];
  contract: string;
}

export function buildProductHandoff(
  product: Product,
  landing: Landing | null,
): ProductHandoff {
  const landingSlug = landing?.slug ?? product.slug;

  return {
    schemaVersion: "1.0",
    generatedAt: new Date().toISOString(),
    product: {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      priceCop: product.price_cop,
      compareAtPriceCop: product.compare_at_price_cop,
      variants: product.variants ?? [],
      images: product.images.map((image) => ({
        url: image.url,
        alt: image.alt,
        ...(image.publicId ? { publicId: image.publicId } : {}),
      })),
      videos: (product.videos ?? []).map((video) => ({
        url: video.url,
        alt: video.alt ?? "",
        ...(video.publicId ? { publicId: video.publicId } : {}),
      })),
    },
    landing: {
      slug: landingSlug,
      published: landing?.published ?? false,
      route: `/${landingSlug}/`,
    },
    orderFields: [
      "firstName",
      "lastName",
      "phone",
      "city",
      "department",
      "address",
      "complement",
      ...((product.variants ?? []).length > 0 ? ["variantId"] : []),
    ],
    contract: "docs/LANDING_SPEC.md",
  };
}

export function handoffToClipboard(handoff: ProductHandoff): string {
  return JSON.stringify(handoff, null, 2);
}
