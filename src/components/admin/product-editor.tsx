"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Archive,
  Film,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ProductInfoSection, ProductLandingSection, ProductPreviewCard } from "@/components/admin/product-editor-sections";
import { ProductVariantsSection } from "@/components/admin/product-variants-section";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/api/errors";
import {
  getLandingForProduct,
  upsertLandingForProduct,
} from "@/lib/api/landings";
import {
  createProduct,
  getProduct,
  updateProduct,
  updateProductStatus,
} from "@/lib/api/products";
import { productSchema, landingSchema, type ProductInput } from "@/lib/schemas";
import {
  getAccessToken,
  purgeCloudinary,
  uploadCloudinary,
  type CloudinaryAsset,
} from "@/lib/cloudinary";
import { slugify } from "@/lib/utils";

interface ProductEditorProps {
  mode: "create" | "edit";
  productId?: string;
}

const EMPTY_VALUES: ProductInput = {
  name: "",
  slug: "",
  description: "",
  price_cop: 0,
  compare_at_price_cop: null,
  images: [],
  videos: [],
  variants: [],
  status: "draft",
};

export function ProductEditor({ mode, productId }: ProductEditorProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(productId ?? null);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [landingSlug, setLandingSlug] = useState("");
  const [landingSlugTouched, setLandingSlugTouched] = useState(false);
  const [published, setPublished] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const pendingDeletes = useRef<string[]>([]);
  const pendingVideoDeletes = useRef<string[]>([]);

  const form = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: EMPTY_VALUES,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "images",
  });

  const {
    fields: videoFields,
    append: appendVideo,
    remove: removeVideo,
  } = useFieldArray({
    control: form.control,
    name: "videos",
  });

  const name = useWatch({
    control: form.control,
    name: "name",
    defaultValue: EMPTY_VALUES.name,
  });
  const description = useWatch({
    control: form.control,
    name: "description",
    defaultValue: EMPTY_VALUES.description,
  });
  const productSlug = useWatch({
    control: form.control,
    name: "slug",
    defaultValue: EMPTY_VALUES.slug,
  });
  const images = useWatch({
    control: form.control,
    name: "images",
    defaultValue: EMPTY_VALUES.images,
  });
  const videos = useWatch({
    control: form.control,
    name: "videos",
    defaultValue: EMPTY_VALUES.videos,
  });
  const price = useWatch({
    control: form.control,
    name: "price_cop",
    defaultValue: EMPTY_VALUES.price_cop,
  });

  const landingSlugError = useMemo(() => {
    const value = landingSlug.trim();
    if (!value) return null;
    const parsed = landingSchema.pick({ slug: true }).safeParse({ slug: value });
    if (parsed.success) return null;
    return parsed.error.issues[0]?.message ?? "Slug de landing inválido.";
  }, [landingSlug]);

  useEffect(() => {
    if (mode !== "create") return;
    if (!landingSlugTouched) {
      setLandingSlug(slugify(name));
    }
  }, [name, mode, landingSlugTouched]);

  useEffect(() => {
    if (mode !== "create") return;
    if (!form.formState.dirtyFields.slug) {
      form.setValue("slug", slugify(name), { shouldValidate: false });
    }
  }, [name, form, mode]);

  useEffect(() => {
    if (mode !== "edit" || !productId) return;

    let cancelled = false;
    setLoading(true);

    Promise.all([getProduct(productId), getLandingForProduct(productId)])
      .then(([product, landing]) => {
        if (cancelled) return;
        if (!product) {
          setError("El producto no existe o fue eliminado.");
          return;
        }
        form.reset({
          name: product.name,
          slug: product.slug,
          description: product.description,
          price_cop: product.price_cop,
          compare_at_price_cop: product.compare_at_price_cop,
          images: product.images,
          videos: product.videos ?? [],
          variants: product.variants ?? [],
          status: product.status,
        });
        setLandingSlug(landing?.slug ?? product.slug);
        setLandingSlugTouched(Boolean(landing));
        setPublished(landing?.published ?? false);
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
  }, [form, mode, productId]);

  async function handleUpload(file: File) {
    setUploading(true);
    try {
      const token = await getAccessToken();
      const uploaded = await uploadCloudinary(file, "image", token);

      append({
        url: uploaded.url,
        alt: form.getValues("name") || file.name.replace(/\.[^.]+$/, ""),
        publicId: uploaded.publicId,
      });
      toast.success("Imagen subida.");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleRemove(index: number) {
    const current = form.getValues("images")[index];
    const publicId = current?.publicId;
    if (publicId) pendingDeletes.current.push(publicId);
    remove(index);
  }

  async function purgePendingDeletes() {
    const pending: CloudinaryAsset[] = [
      ...pendingDeletes.current.map((publicId) => ({
        publicId,
        resourceType: "image" as const,
      })),
      ...pendingVideoDeletes.current.map((publicId) => ({
        publicId,
        resourceType: "video" as const,
      })),
    ];
    if (pending.length === 0) return;

    let token: string;
    try {
      token = await getAccessToken();
    } catch {
      return;
    }

    const failed = await purgeCloudinary(pending, token);

    pendingDeletes.current = failed
      .filter((item) => item.resourceType === "image")
      .map((item) => item.publicId);
    pendingVideoDeletes.current = failed
      .filter((item) => item.resourceType === "video")
      .map((item) => item.publicId);

    if (failed.length > 0) {
      toast.error("Algunos archivos no se pudieron borrar de Cloudinary.");
    }
  }

  async function handleVideoUpload(file: File) {
    setUploadingVideo(true);
    try {
      const token = await getAccessToken();
      const uploaded = await uploadCloudinary(file, "video", token);

      appendVideo({
        url: uploaded.url,
        alt: "",
        publicId: uploaded.publicId,
      });
      toast.success("Video subido.");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setUploadingVideo(false);
    }
  }

  function handleVideoRemove(index: number) {
    const current = form.getValues("videos")[index];
    const publicId = current?.publicId;
    if (publicId) pendingVideoDeletes.current.push(publicId);
    removeVideo(index);
  }

  async function onSubmit(values: ProductInput) {
    if (landingSlugError) {
      setError(landingSlugError);
      toast.error(landingSlugError);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const product =
        mode === "edit" && productId
          ? await updateProduct(productId, values)
          : createdId
            ? await updateProduct(createdId, values)
            : await createProduct(values);

      if (!createdId) setCreatedId(product.id);

      const landing = await upsertLandingForProduct({
        product_id: product.id,
        slug: landingSlug.trim() || product.slug,
        published,
      });

      await purgePendingDeletes();

      toast.success(
        mode === "edit"
          ? "Producto actualizado."
          : "Producto creado. Ya puedes copiar su JSON.",
      );
      router.push(`/admin/products/?saved=${landing.id}`);
    } catch (caught) {
      const message = getErrorMessage(caught);
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!productId) return;
    setSaving(true);
    try {
      await updateProductStatus(productId, "archived");
      const landing = await getLandingForProduct(productId);
      if (landing?.published) {
        await upsertLandingForProduct({
          product_id: productId,
          slug: landing.slug,
          published: false,
        });
      }
      toast.success("Producto archivado y landing despublicada.");
      router.push("/admin/products/");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setSaving(false);
      setArchiveOpen(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-52 rounded-xl" />
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-[520px] rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && mode === "edit" && !form.formState.isDirty) {
    return (
      <div className="rounded-2xl border border-danger/15 bg-danger/5 p-6">
        <p className="font-semibold text-danger">{error}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/admin/products/">
            <ArrowLeft className="size-4" /> Volver a productos
          </Link>
        </Button>
      </div>
    );
  }

  return (
    // eslint-disable-next-line react-hooks/refs
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon-sm">
            <Link href="/admin/products/" aria-label="Volver">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              {mode === "create" ? "Nuevo producto" : "Editar producto"}
            </h2>
            <p className="text-xs text-muted">
              {mode === "create"
                ? "Define el producto y su landing. Podrás publicar después."
                : "Los cambios de precio e imágenes se reflejan en vivo."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {mode === "edit" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-danger hover:bg-danger/5"
              onClick={() => setArchiveOpen(true)}
            >
              <Archive className="size-3.5" /> Archivar
            </Button>
          ) : null}
          <Button type="submit" variant="lime" disabled={saving || Boolean(landingSlugError)}>
            {saving ? <Spinner /> : <Save className="size-4" />}
            {saving ? "Guardando…" : "Guardar producto"}
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-danger/15 bg-danger/5 px-4 py-3 text-xs text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <ProductInfoSection form={form} description={description} />
          <ProductVariantsSection form={form} />

          <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Imágenes</h3>
                <p className="mt-1 text-xs text-muted">
                  La primera imagen será la principal. Usa Cloudinary o pega una URL.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleUpload(file);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? <Spinner /> : <Upload className="size-3.5" />}
                  Subir
                </Button>
                <Button
                  type="button"
                  variant="lime"
                  size="sm"
                  onClick={() => append({ url: "", alt: "" })}
                >
                  <Plus className="size-3.5" /> URL
                </Button>
              </div>
            </div>

            {fields.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ink/15 px-5 py-8 text-center">
                <ImagePlus className="mx-auto size-6 text-muted/50" />
                <p className="mt-2 text-xs text-muted">
                  Agrega al menos una imagen para publicar la landing.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {fields.map((field, index) => {
                  const current = images[index];
                  return (
                    <div
                      key={field.id}
                      className="flex gap-3 rounded-xl border border-ink/10 p-3"
                    >
                      <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-paper-2">
                        {current?.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={current.url}
                            alt={current.alt || "Imagen"}
                            className="size-full object-cover"
                          />
                        ) : (
                          <div className="grid size-full place-items-center text-muted/40">
                            <ImagePlus className="size-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <Input
                          placeholder="https://res.cloudinary.com/…"
                          {...form.register(`images.${index}.url`)}
                        />
                        <Input
                          placeholder="Texto alternativo"
                          {...form.register(`images.${index}.alt`)}
                        />
                        {form.formState.errors.images?.[index]?.url ? (
                          <p className="text-[10px] text-danger">
                            {form.formState.errors.images[index]?.url?.message}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="shrink-0 self-start text-muted hover:text-danger"
                        onClick={() => void handleRemove(index)}
                        aria-label="Eliminar imagen"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
            {form.formState.errors.images?.root?.message ? (
              <p className="mt-2 text-[11px] text-danger">
                {form.formState.errors.images.root.message}
              </p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Videos (opcional)</h3>
                <p className="mt-1 text-xs text-muted">
                  Videos cortos para la landing. Usa Cloudinary o pega una URL.
                </p>
              </div>
              <div className="flex gap-2">
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleVideoUpload(file);
                    event.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingVideo || videoFields.length >= 4}
                  onClick={() => videoInputRef.current?.click()}
                >
                  {uploadingVideo ? <Spinner /> : <Upload className="size-3.5" />}
                  Subir
                </Button>
                <Button
                  type="button"
                  variant="lime"
                  size="sm"
                  disabled={videoFields.length >= 4}
                  onClick={() => appendVideo({ url: "", alt: "" })}
                >
                  <Plus className="size-3.5" /> URL
                </Button>
              </div>
            </div>

            {videoFields.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ink/15 px-5 py-8 text-center">
                <Film className="mx-auto size-6 text-muted/50" />
                <p className="mt-2 text-xs text-muted">
                  Sin videos. Puedes agregar hasta 4.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {videoFields.map((field, index) => {
                  const current = videos[index];
                  return (
                    <div
                      key={field.id}
                      className="flex gap-3 rounded-xl border border-ink/10 p-3"
                    >
                      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-paper-2">
                        {current?.url ? (
                          <video
                            src={current.url}
                            className="size-full object-cover"
                            muted
                          />
                        ) : (
                          <Film className="size-5 text-muted/40" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <Input
                          placeholder="https://res.cloudinary.com/…/video/upload/…"
                          {...form.register(`videos.${index}.url`)}
                        />
                        <Input
                          placeholder="Descripción corta (opcional)"
                          {...form.register(`videos.${index}.alt`)}
                        />
                        {form.formState.errors.videos?.[index]?.url ? (
                          <p className="text-[10px] text-danger">
                            {form.formState.errors.videos[index]?.url?.message}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="shrink-0 self-start text-muted hover:text-danger"
                        onClick={() => handleVideoRemove(index)}
                        aria-label="Eliminar video"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
            {form.formState.errors.videos?.root?.message ? (
              <p className="mt-2 text-[11px] text-danger">
                {form.formState.errors.videos.root.message}
              </p>
            ) : null}
          </section>
        </div>

        <div className="space-y-4">
          <ProductLandingSection
            form={form}
            landingSlug={landingSlug}
            landingSlugError={landingSlugError}
            productSlug={productSlug}
            published={published}
            onLandingSlugChange={(value) => {
              setLandingSlug(value);
              setLandingSlugTouched(true);
            }}
            onPublishedChange={(checked) => {
              setPublished(checked);
              if (checked && form.getValues("status") !== "active") {
                toast.info("El producto se marcó como activo para publicar.");
              }
            }}
          />

          <ProductPreviewCard
            image={images[0]}
            name={name}
            price={Number(price) || 0}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-ink/10 pt-4 lg:hidden">
        <Button type="button" variant="outline" asChild>
          <Link href="/admin/products/">Cancelar</Link>
        </Button>
        <Button type="submit" variant="lime" disabled={saving || Boolean(landingSlugError)}>
          {saving ? <Spinner /> : <Save className="size-4" />}
          Guardar
        </Button>
      </div>

      <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archivar producto</DialogTitle>
            <DialogDescription>
              El producto dejará de mostrarse en la landing y se despublicará la
              página. Los pedidos históricos se conservan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setArchiveOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleArchive()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Archive className="size-4" />}
              Archivar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
