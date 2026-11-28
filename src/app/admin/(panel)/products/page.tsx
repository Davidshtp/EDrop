"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  ImageIcon,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { ProductStatusBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { listLandings } from "@/lib/api/landings";
import { deleteProduct, listProducts } from "@/lib/api/products";
import {
  buildProductHandoff,
  handoffToClipboard,
} from "@/lib/product-json";
import { getAccessToken, purgeCloudinary } from "@/lib/cloudinary";
import type { Landing, Product, ProductStatus } from "@/lib/types";
import { formatCOP } from "@/lib/utils";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [landings, setLandings] = useState<Landing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProductStatus | "all">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([listProducts(), listLandings()])
      .then(([productRows, landingRows]) => {
        if (cancelled) return;
        setProducts(productRows);
        setLandings(landingRows);
      })
      .catch((caught) => {
        if (!cancelled) setError(getErrorMessage(caught));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const landingByProduct = useMemo(
    () => new Map(landings.map((landing) => [landing.product_id, landing])),
    [landings],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesStatus = status === "all" || product.status === status;
      const matchesSearch =
        term.length === 0 ||
        product.name.toLowerCase().includes(term) ||
        product.slug.toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [products, search, status]);

  async function copyJson(product: Product) {
    const handoff = buildProductHandoff(product, landingByProduct.get(product.id) ?? null);
    try {
      await navigator.clipboard.writeText(handoffToClipboard(handoff));
      setCopiedId(product.id);
      toast.success("JSON copiado. Pégalo en tu IA junto al contrato.");
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("No pudimos copiar el JSON. Revisa permisos del navegador.");
    }
  }

  async function purgeProductImages(product: Product) {
    const assets = product.images
      .map((image) => image.publicId)
      .filter((id): id is string => Boolean(id))
      .map((publicId) => ({ publicId, resourceType: "image" as const }));
    if (assets.length === 0) return;

    let token: string;
    try {
      token = await getAccessToken();
    } catch {
      return;
    }

    await purgeCloudinary(assets, token);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      await purgeProductImages(deleteTarget);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setLandings((prev) =>
        prev.filter((l) => l.product_id !== deleteTarget.id),
      );
      toast.success("Producto eliminado.");
      setDeleteTarget(null);
    } catch (caught) {
      const raw = getErrorMessage(caught);
      const message = /foreign key|orders/i.test(raw)
        ? "No se puede eliminar: el producto tiene pedidos asociados. Archívalo en su lugar."
        : raw;
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
            <Input
              placeholder="Buscar producto o slug…"
              className="pl-10"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="w-36 shrink-0">
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value as ProductStatus | "all")}
              aria-label="Filtrar por estado"
            >
              <option value="all">Todos</option>
              <option value="active">Activos</option>
              <option value="draft">Borradores</option>
              <option value="archived">Archivados</option>
            </Select>
          </div>
        </div>
        <Button asChild variant="lime">
          <Link href="/admin/products/new/">
            <Plus className="size-4" /> Nuevo producto
          </Link>
        </Button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-danger/15 bg-danger/5 p-5 text-sm text-danger">
          <p className="font-semibold">No pudimos cargar los productos.</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={products.length === 0 ? PackagePlus : SlidersHorizontal}
          title={products.length === 0 ? "Tu catálogo está vacío" : "Sin resultados"}
          description={
            products.length === 0
              ? "Crea tu primer producto. Después podrás copiar su JSON para que tu IA construya la landing."
              : "Prueba con otro término o cambia el filtro de estado."
          }
          action={
            products.length === 0 ? (
              <Button asChild variant="lime">
                <Link href="/admin/products/new/">
                  <PackagePlus className="size-4" /> Crear producto
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product, index) => {
            const landing = landingByProduct.get(product.id);
            const image = product.images[0];
            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
                style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-paper-2">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={image.url}
                      alt={image.alt}
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid size-full place-items-center text-muted/50">
                      <ImageIcon className="size-8" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <ProductStatusBadge status={product.status} />
                    {landing ? (
                      <Badge variant={landing.published ? "success" : "neutral"}>
                        {landing.published ? "Landing pública" : "Landing oculta"}
                      </Badge>
                    ) : (
                      <Badge variant="outline">Sin landing</Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-ink">
                        {product.name}
                      </h2>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        /{landing?.slug ?? product.slug}/
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">
                      {formatCOP(product.price_cop)}
                    </p>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                    {product.description}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-[10px] text-muted">
                    <span>{product.images.length} imágenes</span>
                    {product.compare_at_price_cop ? (
                      <span className="line-through">
                        {formatCOP(product.compare_at_price_cop)}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-auto flex items-center gap-1.5 pt-4">
                    <Button asChild size="sm" variant="outline" className="flex-1">
                      <Link href={`/admin/products/edit/?id=${product.id}`}>
                        <Pencil className="size-3.5" /> Editar
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void copyJson(product)}
                      title="Copiar JSON para la IA"
                    >
                      {copiedId === product.id ? (
                        <Check className="size-3.5 text-success" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </Button>
                    {landing?.published ? (
                      <Button asChild size="sm" variant="ghost" title="Ver landing">
                        <Link href={`/${landing.slug}/`} target="_blank">
                          <ArrowUpRight className="size-3.5" />
                        </Link>
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger/5 hover:text-danger"
                      title="Eliminar producto"
                      onClick={() => setDeleteTarget(product)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && products.length > 0 ? (
        <div className="flex items-center gap-2 rounded-2xl border border-ink/10 bg-white/60 px-4 py-3 text-[11px] text-muted">
          <Package className="size-3.5 shrink-0" />
          <p>
            Cada producto tiene una sola landing. Al editar precio, descripción o
            imágenes, la página pública se actualiza sin volver a desplegar.
          </p>
        </div>
      ) : null}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar producto</DialogTitle>
            <DialogDescription>
              Se eliminará <strong>{deleteTarget?.name}</strong> y su landing. Las
              imágenes se borrarán de Cloudinary. Los pedidos históricos se conservan.
              Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => void confirmDelete()}
              disabled={deleting}
            >
              <Trash2 className="size-4" /> Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
