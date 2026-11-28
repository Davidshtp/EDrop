"use client";

import { ExternalLink, ImagePlus } from "lucide-react";
import Link from "next/link";
import type { UseFormReturn } from "react-hook-form";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ProductInput } from "@/lib/schemas";
import type { ProductImage } from "@/lib/types";
import { formatCOP } from "@/lib/utils";

export function ProductInfoSection({
  form,
  description,
}: {
  form: UseFormReturn<ProductInput>;
  description: string;
}) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6">
      <div className="mb-5">
        <h3 className="text-sm font-semibold">Información del producto</h3>
        <p className="mt-1 text-xs text-muted">
          Esto es lo que verá el cliente en la landing.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            placeholder="Ej. Reloj minimalista Atlas"
            {...form.register("name")}
          />
          <FieldError message={form.formState.errors.name?.message} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="slug">Slug del producto</Label>
            <Input id="slug" placeholder="mi-producto" {...form.register("slug")} />
            <FieldError message={form.formState.errors.slug?.message} />
            {!form.formState.errors.slug ? (
              <p className="mt-1 text-[10px] text-muted">
                Se usa para identificar el producto en la base de datos.
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="status">Estado</Label>
            <Select id="status" {...form.register("status")}>
              <option value="draft">Borrador</option>
              <option value="active">Activo</option>
              <option value="archived">Archivado</option>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="description">Descripción</Label>
          <Textarea
            id="description"
            rows={6}
            placeholder="Describe el producto, sus materiales, medidas y beneficios…"
            {...form.register("description")}
          />
          <div className="mt-1 flex items-center justify-between">
            <FieldError message={form.formState.errors.description?.message} />
            {!form.formState.errors.description ? (
              <span className="text-[10px] text-muted">
                La landing puede usar este texto o su propio copy.
              </span>
            ) : null}
            <span className="text-[10px] text-muted">{description.length}/4000</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="price_cop">Precio de venta (COP)</Label>
            <Input
              id="price_cop"
              type="number"
              min={0}
              step={100}
              placeholder="89900"
              {...form.register("price_cop", {
                setValueAs: (value) => (value === "" ? 0 : Number(value)),
              })}
            />
            <FieldError message={form.formState.errors.price_cop?.message} />
          </div>
          <div>
            <Label htmlFor="compare_at_price_cop">Precio tachado (opcional)</Label>
            <Input
              id="compare_at_price_cop"
              type="number"
              min={0}
              step={100}
              placeholder="129900"
              {...form.register("compare_at_price_cop", {
                setValueAs: (value) => (value === "" ? null : Number(value)),
              })}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProductLandingSection({
  form,
  landingSlug,
  landingSlugError,
  productSlug,
  published,
  onLandingSlugChange,
  onPublishedChange,
}: {
  form: UseFormReturn<ProductInput>;
  landingSlug: string;
  landingSlugError: string | null;
  productSlug: string;
  published: boolean;
  onLandingSlugChange: (value: string) => void;
  onPublishedChange: (value: boolean) => void;
}) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Landing</h3>
          <p className="mt-1 text-xs text-muted">Una sola página por producto.</p>
        </div>
        <Badge variant={published ? "success" : "neutral"}>
          {published ? "Pública" : "Oculta"}
        </Badge>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="landingSlug">Slug de la landing</Label>
          <Input
            id="landingSlug"
            placeholder="mi-producto"
            value={landingSlug}
            aria-invalid={landingSlugError ? true : undefined}
            onChange={(event) => onLandingSlugChange(event.target.value)}
          />
          {landingSlugError ? (
            <p className="mt-1 text-[11px] text-danger">{landingSlugError}</p>
          ) : (
            <p className="mt-1 text-[10px] text-muted">
              Ruta pública: /{landingSlug || productSlug || "slug"}/
            </p>
          )}
        </div>

        <div className="flex items-start justify-between gap-4 rounded-xl bg-paper-2/70 p-3.5">
          <div>
            <p className="text-xs font-semibold">Publicar landing</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              El middleware valida en Supabase. La página debe existir en el build.
            </p>
          </div>
          <Switch
            checked={published}
            onCheckedChange={(checked) => {
              onPublishedChange(checked);
              if (checked && form.getValues("status") !== "active") {
                form.setValue("status", "active", { shouldDirty: true });
              }
            }}
          />
        </div>

        {published && landingSlug ? (
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link href={`/${landingSlug}/`} target="_blank">
              <ExternalLink className="size-3.5" /> Ver landing
            </Link>
          </Button>
        ) : null}
      </div>
    </section>
  );
}

export function ProductPreviewCard({
  image,
  name,
  price,
}: {
  image?: ProductImage;
  name: string;
  price: number;
}) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft">
      <h3 className="text-sm font-semibold">Vista rápida</h3>
      <div className="mt-4 overflow-hidden rounded-xl border border-ink/10">
        <div className="aspect-[4/3] bg-paper-2">
          {image?.url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              alt={image.alt || "Producto"}
              className="size-full object-cover"
            />
          ) : (
            <div className="grid size-full place-items-center text-muted/40">
              <ImagePlus className="size-6" />
            </div>
          )}
        </div>
        <div className="p-3.5">
          <p className="truncate text-sm font-semibold">
            {name || "Nombre del producto"}
          </p>
          <p className="mt-1 text-xs font-semibold text-forest">
            {formatCOP(Number(price) || 0)}
          </p>
        </div>
      </div>
    </section>
  );
}
