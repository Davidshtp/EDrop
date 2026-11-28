import { z } from "zod";

import { COLOMBIA_DEPARTMENTS, SLUG_PATTERN, isReservedSlug } from "./constants";
import { productVariantsSchema } from "./variants";

const phoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .refine((value) => /^3\d{9}$/.test(value), {
    message: "Ingresa un celular colombiano de 10 dígitos.",
  });

export const orderFormSchema = z.object({
  variantId: z.union([z.string().uuid("Selecciona una variante válida."), z.literal("")]).optional(),
  firstName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre.")
    .max(60, "Máximo 60 caracteres."),
  lastName: z
    .string()
    .trim()
    .min(2, "Ingresa tu apellido.")
    .max(60, "Máximo 60 caracteres."),
  phone: phoneSchema,
  city: z
    .string()
    .trim()
    .min(2, "Ingresa tu ciudad.")
    .max(80, "Máximo 80 caracteres."),
  department: z.enum(COLOMBIA_DEPARTMENTS, {
    message: "Selecciona tu departamento.",
  }),
  address: z
    .string()
    .trim()
    .min(8, "Ingresa una dirección completa.")
    .max(180, "Máximo 180 caracteres."),
  complement: z
    .string()
    .trim()
    .max(180, "Máximo 180 caracteres.")
    .optional(),
});

export type OrderFormInput = z.infer<typeof orderFormSchema>;

export const createOrderSchema = orderFormSchema.extend({
  landingSlug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(SLUG_PATTERN, "Slug inválido."),
  quantity: z.coerce.number().int().min(1).max(5).default(1),
  turnstileToken: z.string().optional(),
  website: z.string().max(200).optional(),
  sessionId: z.string().max(80).optional(),
  utm: z
    .object({
      source: z.string().max(80).optional(),
      medium: z.string().max(80).optional(),
      campaign: z.string().max(80).optional(),
      content: z.string().max(80).optional(),
      term: z.string().max(80).optional(),
    })
    .optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const productImageSchema = z.object({
  url: z.string().url("URL de imagen inválida."),
  alt: z.string().trim().min(1, "Describe la imagen.").max(120),
  publicId: z.string().max(200).optional(),
});

export const productVideoSchema = z.object({
  url: z.string().url("URL de video inválida."),
  alt: z.string().trim().max(120),
  publicId: z.string().max(200).optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre.").max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(SLUG_PATTERN, "Usa minúsculas, números y guiones.")
    .refine((value) => !isReservedSlug(value), "Ese slug está reservado."),
  description: z
    .string()
    .trim()
    .min(10, "Describe el producto.")
    .max(4000, "Máximo 4000 caracteres."),
  price_cop: z
    .number({ message: "Ingresa un precio válido." })
    .int("Usa un precio entero.")
    .min(0)
    .max(100_000_000),
  compare_at_price_cop: z
    .number({ message: "Ingresa un precio válido." })
    .int()
    .min(0)
    .max(100_000_000)
    .nullable()
    .optional(),
  images: z
    .array(productImageSchema)
    .min(1, "Agrega al menos una imagen.")
    .max(8, "Máximo 8 imágenes."),
  videos: z
    .array(productVideoSchema)
    .max(4, "Máximo 4 videos."),
  variants: productVariantsSchema,
  status: z.enum(["draft", "active", "archived"]),
});

export type ProductInput = z.infer<typeof productSchema>;

export const landingSchema = z.object({
  product_id: z.string().uuid(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(SLUG_PATTERN, "Usa minúsculas, números y guiones.")
    .refine((value) => !isReservedSlug(value), "Ese slug está reservado."),
  published: z.boolean().default(false),
});

export const settingsSchema = z.object({
  notification_email: z.string().trim().email("Correo inválido."),
  whatsapp_number: z
    .string()
    .trim()
    .max(20)
    .refine((value) => value === "" || /^\+?\d{7,15}$/.test(value), {
      message: "Usa formato internacional, ej. +573001234567.",
    }),
  brand_name: z.string().trim().min(2).max(60),
});

export type SettingsInput = z.infer<typeof settingsSchema>;

export const trackEventSchema = z.object({
  landingSlug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(SLUG_PATTERN),
  eventType: z.enum(["page_view", "form_start", "form_submit"]),
  sessionId: z.string().max(80).optional(),
  path: z.string().max(300).optional(),
  referrer: z.string().max(500).optional(),
  utm: z
    .object({
      source: z.string().max(80).optional(),
      medium: z.string().max(80).optional(),
      campaign: z.string().max(80).optional(),
      content: z.string().max(80).optional(),
      term: z.string().max(80).optional(),
    })
    .optional(),
  device: z.enum(["mobile", "tablet", "desktop"]).optional(),
});

export type TrackEventInput = z.infer<typeof trackEventSchema>;

export const cloudinarySignatureSchema = z.object({
  folder: z.string().max(120).default("edrop/products"),
});

export type CloudinarySignatureInput = z.infer<
  typeof cloudinarySignatureSchema
>;
