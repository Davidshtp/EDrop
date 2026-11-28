"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  PanelsTopLeft,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { ProductStatusBadge } from "@/components/admin/status-badge";
import { LandingMetrics } from "@/components/admin/landing-metrics";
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/api/errors";
import { getDashboardData, type DashboardData } from "@/lib/api/dashboard";
import {
  createLanding,
  listLandings,
  updateLanding,
} from "@/lib/api/landings";
import { listProducts, updateProductStatus } from "@/lib/api/products";
import type { LandingWithProduct, Product } from "@/lib/types";
import { formatDate } from "@/lib/utils";

import manifest from "@/generated/landings.manifest.json";

interface LandingsManifest {
  generatedAt: string;
  landings: { slug: string; configPath: string }[];
}

export default function LandingsPage() {
  const [landings, setLandings] = useState<LandingWithProduct[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkSlug, setLinkSlug] = useState("");
  const [linkProductId, setLinkProductId] = useState("");
  const [linking, setLinking] = useState(false);
  const [stats, setStats] = useState<DashboardData | null>(null);

  const manifestData = manifest as LandingsManifest;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([listLandings(), listProducts(), getDashboardData(30)])
      .then(([landingRows, productRows, dashboard]) => {
        if (cancelled) return;
        setLandings(landingRows);
        setProducts(productRows);
        setStats(dashboard);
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

  const detected = useMemo(() => {
    const linkedSlugs = new Set(landings.map((landing) => landing.slug));
    return manifestData.landings.filter((entry) => !linkedSlugs.has(entry.slug));
  }, [landings, manifestData.landings]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return landings;
    return landings.filter(
      (landing) =>
        landing.slug.toLowerCase().includes(term) ||
        landing.product?.name.toLowerCase().includes(term),
    );
  }, [landings, search]);

  const published = landings.filter((landing) => landing.published).length;

  const perfByLanding = useMemo(
    () => new Map((stats?.landings ?? []).map((item) => [item.landingId, item])),
    [stats],
  );

  async function togglePublished(landing: LandingWithProduct, next: boolean) {
    setBusyId(landing.id);
    try {
      if (next && landing.product?.status !== "active") {
        await updateProductStatus(landing.product_id, "active");
      }
      const updated = await updateLanding(landing.id, { published: next });
      setLandings((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item,
        ),
      );
      toast.success(next ? "Landing publicada." : "Landing despublicada.");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setBusyId(null);
    }
  }

  async function handleLink() {
    if (!linkSlug || !linkProductId) return;
    setLinking(true);
    try {
      const landing = await createLanding({
        product_id: linkProductId,
        slug: linkSlug,
        published: false,
      });
      const product = products.find((item) => item.id === linkProductId);
      if (product) {
        setLandings((current) => [
          { ...landing, product } as LandingWithProduct,
          ...current,
        ]);
      }
      toast.success("Landing vinculada. Publícala cuando esté lista.");
      setLinkOpen(false);
      setLinkSlug("");
      setLinkProductId("");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setLinking(false);
    }
  }

  async function copyUrl(landing: LandingWithProduct) {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/${landing.slug}/`,
      );
      toast.success("URL copiada.");
    } catch {
      toast.error("No pudimos copiar la URL.");
    }
  }

  function openLinkDialog(slug: string) {
    setLinkSlug(slug);
    setLinkProductId("");
    setLinkOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
          <Input
            placeholder="Buscar landing o producto…"
            className="pl-10"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success">
            <Eye className="size-3" /> {published} públicas
          </Badge>
          <Badge variant="neutral">
            <EyeOff className="size-3" /> {landings.length - published} ocultas
          </Badge>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-danger/15 bg-danger/5 p-5 text-sm text-danger">
          <p className="font-semibold">No pudimos cargar las landings.</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      ) : null}

      {detected.length > 0 ? (
        <section className="rounded-2xl border border-lime-strong/30 bg-lime/15 p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink text-lime">
              <Sparkles className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">
                Detectadas en el código ({detected.length})
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink/60">
                Estas landings existen en el build pero aún no están vinculadas a un
                producto en Supabase.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {detected.map((entry) => (
                  <Button
                    key={entry.slug}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openLinkDialog(entry.slug)}
                    className="border-ink/20 bg-white/60"
                  >
                    <Link2 className="size-3.5" /> /{entry.slug}/
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={PanelsTopLeft}
          title={landings.length === 0 ? "Aún no hay landings" : "Sin resultados"}
          description={
            landings.length === 0
              ? "Crea un producto y guarda su landing. También puedes vincular una landing detectada en el código."
              : "Prueba con otro término de búsqueda."
          }
          action={
            <Button asChild variant="lime">
              <Link href="/admin/products/new/">
                <Plus className="size-4" /> Crear producto
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((landing) => (
            <article
              key={landing.id}
              className="flex flex-col gap-4 rounded-2xl border border-ink/10 bg-white p-4 shadow-soft sm:flex-row sm:items-center"
            >
              <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-paper-2">
                {landing.product?.images[0]?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={landing.product.images[0].url}
                    alt={landing.product.images[0].alt}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-muted/40">
                    <PanelsTopLeft className="size-5" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-sm font-semibold">
                    {landing.product?.name ?? "Producto eliminado"}
                  </h2>
                  {landing.product ? (
                    <ProductStatusBadge status={landing.product.status} />
                  ) : null}
                  <Badge variant={landing.published ? "success" : "neutral"}>
                    {landing.published ? "Pública" : "Oculta"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  /{landing.slug}/ · actualizada {formatDate(landing.updated_at)}
                </p>
                {perfByLanding.get(landing.id) ? (
                  <LandingMetrics perf={perfByLanding.get(landing.id)!} />
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void copyUrl(landing)}
                  title="Copiar URL"
                >
                  <Copy className="size-3.5" />
                </Button>
                {landing.published ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/${landing.slug}/`} target="_blank">
                      <ExternalLink className="size-3.5" /> Abrir
                    </Link>
                  </Button>
                ) : null}
                <div className="flex items-center gap-2 rounded-full border border-ink/10 px-3 py-1.5">
                  {busyId === landing.id ? (
                    <Spinner className="size-3.5" />
                  ) : landing.published ? (
                    <Check className="size-3.5 text-success" />
                  ) : (
                    <EyeOff className="size-3.5 text-muted" />
                  )}
                  <span className="text-[11px] font-medium">
                    {landing.published ? "Publicada" : "Publicar"}
                  </span>
                  <Switch
                    checked={landing.published}
                    disabled={busyId === landing.id}
                    onCheckedChange={(checked) => void togglePublished(landing, checked)}
                    aria-label={`Publicar ${landing.slug}`}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-2xl border border-ink/10 bg-white/60 px-4 py-3 text-[11px] text-muted">
        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" />
        <p>
          Publicar aquí no crea la página: el HTML debe existir en el build. Si la
          landing no está en <code>src/app/(public)/</code>, el middleware responderá
          404.
        </p>
      </div>

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vincular landing detectada</DialogTitle>
            <DialogDescription>
              Asigna la landing <code>/{linkSlug}/</code> a un producto. La relación
              es 1 a 1.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label htmlFor="link-product">Producto</Label>
              <Select
                id="link-product"
                value={linkProductId}
                onChange={(event) => setLinkProductId(event.target.value)}
              >
                <option value="">Selecciona un producto…</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} (/{product.slug})
                  </option>
                ))}
              </Select>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              Se creará la landing como oculta. Luego podrás publicarla desde esta
              misma página.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="lime"
              disabled={!linkProductId || linking}
              onClick={() => void handleLink()}
            >
              {linking ? <Spinner /> : <Link2 className="size-4" />}
              Vincular
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
