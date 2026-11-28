export type ProductStatus = "draft" | "active" | "archived";

export interface ProductVariant {
  id: string;
  name: string;
  available: boolean;
}

export interface ProductImage {
  url: string;
  alt: string;
  publicId?: string;
}

export interface ProductVideo {
  url: string;
  alt?: string;
  publicId?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price_cop: number;
  compare_at_price_cop: number | null;
  images: ProductImage[];
  videos?: ProductVideo[];
  variants?: ProductVariant[];
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

export interface Landing {
  id: string;
  product_id: string;
  slug: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface LandingWithProduct extends Landing {
  product: Product;
}

export type LandingEventType = "page_view" | "form_start" | "form_submit";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export interface Order {
  id: string;
  order_number: string;
  product_id: string;
  landing_id: string;
  customer_first_name: string;
  customer_last_name: string;
  customer_phone: string;
  customer_city: string;
  customer_department: string;
  customer_address: string;
  customer_complement: string | null;
  product_name_snapshot: string;
  product_price_snapshot: number;
  product_variant_id?: string | null;
  product_variant_name_snapshot?: string | null;
  quantity: number;
  total_cop: number;
  status: OrderStatus;
  dropi_guide: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Settings {
  id: number;
  notification_email: string;
  whatsapp_number: string;
  brand_name: string;
  updated_at: string;
}
