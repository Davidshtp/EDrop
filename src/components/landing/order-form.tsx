"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Turnstile } from "@/components/landing/turnstile";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { COLOMBIA_DEPARTMENTS } from "@/lib/constants";
import { municipalitiesFor } from "@/lib/municipalities";
import { trackMetaPurchase } from "@/lib/meta-pixel";
import { orderFormSchema, type OrderFormInput } from "@/lib/schemas";
import {
  getSessionId,
  getUtmParams,
  trackLandingEvent,
} from "@/lib/tracking";
import type { Product } from "@/lib/types";
import { formatCOP } from "@/lib/utils";
import { resolveOrderVariant } from "@/lib/variants";
import variantStyles from "./variant-picker.module.css";
import formStyles from "./order-form.module.css";

// Decorative swatches for unambiguous color names; sizes and combinations keep text cards.
const COLOR_SWATCHES: Record<string, string> = {
  azul: "#2862bc", negro: "#222222", rojo: "#d93636", verde: "#397a50",
  blanco: "#fafafa", gris: "#92959b", rosa: "#eaa3ba", rosado: "#eaa3ba",
  morado: "#8053ac", violeta: "#8053ac", amarillo: "#f1ca42", naranja: "#ed7c35",
  beige: "#d8c5a5", cafe: "#79533e", marron: "#79533e", plateado: "#bdc3cc", dorado: "#c5a34c",
};

function colorSwatch(name: string): string | undefined {
  const key = name.trim().toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return Object.hasOwn(COLOR_SWATCHES, key) ? COLOR_SWATCHES[key] : undefined;
}

interface OrderFormProps {
  product: Product;
  landingSlug: string;
  ctaLabel?: string;
  quantity?: number;
  totalCop?: number;
  onVariantChange?: (name: string | null) => void;
}

interface SuccessState {
  orderNumber: string;
  variantName?: string | null;
  summary?: { productName: string; variantName: string | null; quantity: number; totalCop: number };
}

const DEFAULT_VALUES: OrderFormInput = {
  firstName: "",
  lastName: "",
  phone: "",
  city: "",
  department: "Bogotá D.C.",
  address: "",
  complement: "",
  variantId: "",
};

export function OrderForm({ product, landingSlug, ctaLabel, quantity = 1, totalCop, onVariantChange }: OrderFormProps) {
  const variants = product.variants ?? [];
  const displayedTotalCop = totalCop ?? product.price_cop * quantity;
  const soldOut = variants.length > 0 && !variants.some(variant => variant.available);
  const form = useForm<OrderFormInput>({
    resolver: zodResolver(orderFormSchema.superRefine((values, context) => {
      const selection = resolveOrderVariant(variants, values.variantId);
      if (!selection.ok) context.addIssue({ code: "custom", path: ["variantId"], message: selection.error });
    })),
    defaultValues: DEFAULT_VALUES,
  });

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<SuccessState | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [honeypot, setHoneypot] = useState("");
  const startedRef = useRef(false);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  const department = useWatch({ control: form.control, name: "department" });
  const variantId = useWatch({ control: form.control, name: "variantId" });
  const selectedVariant = variants.find(variant => variant.id === variantId && variant.available);
  const colorVariants = variants.length > 0 && variants.every(variant => colorSwatch(variant.name));
  const municipalities = municipalitiesFor(department);
  const summaryVariantName = success ? success.summary?.variantName ?? success.variantName ?? null : selectedVariant?.name ?? null;

  useEffect(() => {
    onVariantChange?.(summaryVariantName);
  }, [onVariantChange, summaryVariantName]);

  const orderSummary = (
    <section className={formStyles.summary} aria-label="Resumen del pedido">
      <h4>Resumen del pedido</h4>
      <dl>
        <div><dt>Producto</dt><dd>{success?.summary?.productName ?? product.name}</dd></div>
        {(variants.length > 0 || summaryVariantName) && <div className={formStyles.variantRow}><dt>Variante</dt><dd aria-live="polite">{summaryVariantName ?? (success ? "Sin variante registrada" : "Selecciona una opción arriba")}</dd></div>}
        <div><dt>Cantidad</dt><dd>{success?.summary?.quantity ?? quantity} unidad(es)</dd></div>
        <div className={formStyles.totalRow}><dt>Total contraentrega</dt><dd>{formatCOP(success?.summary?.totalCop ?? displayedTotalCop)}</dd></div>
      </dl>
    </section>
  );

  function markStarted() {
    if (startedRef.current) return;
    startedRef.current = true;
    trackLandingEvent({
      landingSlug,
      eventType: "form_start",
      sessionId: getSessionId(),
      utm: getUtmParams(),
    });
  }

  async function onSubmit(values: OrderFormInput) {
    setSubmitError(null);

    if (turnstileSiteKey && !turnstileToken) {
      setSubmitError("Completa la verificación de seguridad.");
      return;
    }

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          landingSlug,
          quantity,
          turnstileToken: turnstileToken ?? undefined,
          sessionId: getSessionId(),
          utm: getUtmParams(),
          website: honeypot,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { orderNumber?: string; error?: string; field?: string; variantName?: string | null; summary?: SuccessState["summary"] }
        | null;

      if (!response.ok || !payload?.orderNumber) {
        if (payload?.field === "variantId") {
          form.setError("variantId", { message: payload.error }, { shouldFocus: true });
        }
        throw new Error(
          payload?.error ?? "No pudimos registrar tu pedido. Intenta de nuevo.",
        );
      }

      setSuccess({ orderNumber: payload.orderNumber, variantName: payload.variantName, summary: payload.summary });
      if (payload.summary) {
        trackMetaPurchase({
          orderNumber: payload.orderNumber,
          totalCop: payload.summary.totalCop,
          quantity: payload.summary.quantity,
          productId: product.id,
        });
      }
      form.reset(DEFAULT_VALUES);
      setTurnstileToken(null);
      setTurnstileKey((value) => value + 1);
    } catch (caught) {
      setSubmitError(
        caught instanceof Error
          ? caught.message
          : "No pudimos registrar tu pedido. Intenta de nuevo.",
      );
    }
  }

  if (success) {
    return (
      <div className="rounded-3xl border border-forest/15 bg-white p-6 text-center shadow-lift sm:p-8">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-lime text-ink">
          <CheckCircle2 className="size-7" />
        </div>
        <h3 className="mt-5 font-display text-2xl tracking-tight">
          Pedido recibido
        </h3>
        {orderSummary}
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tu número de pedido es{" "}
          <span className="font-mono font-semibold text-ink">
            {success.orderNumber}
          </span>
          . Te escribiremos por WhatsApp para confirmar tu pedido y la entrega.
        </p>
        <div className="mt-5 rounded-xl bg-paper-2/70 px-4 py-3 text-xs text-ink/65">
          <p className="font-semibold text-ink">¿Qué sigue?</p>
          <p className="mt-1">
            Confirma el mensaje de WhatsApp. El pago se hace cuando recibes el
            producto.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="mt-5"
          onClick={() => setSuccess(null)}
        >
          Hacer otro pedido
        </Button>
      </div>
    );
  }

  return (
    <div className={`${formStyles.shell} overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-lift`}>
      <div className="border-b border-ink/10 bg-ink p-5 text-paper sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-lime">
              Pago contraentrega
            </p>
            <h3 className="mt-1 font-display text-2xl tracking-tight">
              Pide el tuyo
            </h3>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.12em] text-paper/65">
              Total
            </p>
            <p className="text-2xl font-bold tracking-tight text-lime">
              {formatCOP(displayedTotalCop)}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        onFocusCapture={markStarted}
        className="space-y-4 p-5 sm:p-6"
      >
        {variants.length > 0 && (
          <fieldset className={variantStyles.picker} aria-describedby={`variant-help${form.formState.errors.variantId ? " variant-error" : ""}`}>
            <legend className={variantStyles.legend}>{colorVariants ? "¿Cuál es tu color?" : "Elige el tuyo"}</legend>
            <p id="variant-help" className={variantStyles.help}>
              {soldOut ? "Todas las opciones están agotadas por ahora." : "Toca la opción que quieres recibir."}
            </p>
            <div className={`${variantStyles.options} ${colorVariants ? variantStyles.colors : ""}`}>
              {variants.map(variant => (
                <label key={variant.id} className={variantStyles.option}>
                  <input type="radio" value={variant.id} disabled={!variant.available}
                    aria-invalid={Boolean(form.formState.errors.variantId)}
                    aria-describedby={form.formState.errors.variantId ? "variant-error" : undefined}
                    {...form.register("variantId")} />
                  <span className={`${variantStyles.card} ${colorVariants ? variantStyles.colorCard : ""}`}>
                    {colorVariants && <span className={variantStyles.swatch} style={{ backgroundColor: colorSwatch(variant.name) }} aria-hidden="true" />}
                    <span className={variantStyles.optionText}>
                      <span className={variantStyles.name}>{variant.name}</span>
                      {!variant.available && <span className={variantStyles.unavailable}>Agotada</span>}
                    </span>
                    <span className={variantStyles.indicator} aria-hidden="true"><Check size={14} strokeWidth={3} /></span>
                  </span>
                </label>
              ))}
            </div>
            <p className={variantStyles.selection} aria-live="polite" aria-atomic="true">
              {selectedVariant ? <><Check size={16} aria-hidden="true" /><span>Elegiste <strong>{selectedVariant.name}</strong></span></> : "Selecciona tu favorita para continuar."}
            </p>
            {form.formState.errors.variantId?.message && (
              <p id="variant-error" role="alert" className={variantStyles.error}>{form.formState.errors.variantId.message}</p>
            )}
          </fieldset>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="firstName">Nombre</Label>
            <Input
              id="firstName"
              autoComplete="given-name"
              placeholder="Tu nombre"
              {...form.register("firstName")}
            />
            <FieldError message={form.formState.errors.firstName?.message} />
          </div>
          <div>
            <Label htmlFor="lastName">Apellido</Label>
            <Input
              id="lastName"
              autoComplete="family-name"
              placeholder="Tu apellido"
              {...form.register("lastName")}
            />
            <FieldError message={form.formState.errors.lastName?.message} />
          </div>
        </div>

        <div>
          <Label htmlFor="department">Departamento</Label>
          <Select
            id="department"
            {...form.register("department", {
              onChange: () => form.setValue("city", ""),
            })}
          >
            {COLOMBIA_DEPARTMENTS.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </Select>
          <FieldError message={form.formState.errors.department?.message} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="phone">Celular</Label>
            <Input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="300 123 4567"
              {...form.register("phone")}
            />
            <FieldError message={form.formState.errors.phone?.message} />
          </div>
          <div>
            <Label htmlFor="city">Ciudad / Municipio</Label>
            <Select
              id="city"
              disabled={municipalities.length === 0}
              {...form.register("city")}
            >
              <option value="" disabled>
                {municipalities.length > 0
                  ? "Selecciona tu municipio"
                  : "Sin municipios"}
              </option>
              {municipalities.map((municipality) => (
                <option key={municipality} value={municipality}>
                  {municipality}
                </option>
              ))}
            </Select>
            <FieldError message={form.formState.errors.city?.message} />
          </div>
        </div>

        <div>
          <Label htmlFor="address">Dirección</Label>
          <Input
            id="address"
            autoComplete="street-address"
            placeholder="Calle 123 #45-67"
            {...form.register("address")}
          />
          <FieldError message={form.formState.errors.address?.message} />
        </div>

        <div>
          <Label htmlFor="complement">Complemento (opcional)</Label>
          <Textarea
            id="complement"
            rows={2}
            placeholder="Apartamento, torre, barrio o indicaciones para el transportador."
            className="min-h-16"
            {...form.register("complement")}
          />
        </div>

        <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
          <label htmlFor="website">No completar</label>
          <input
            id="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </div>

        {orderSummary}

        {turnstileSiteKey ? (
          <Turnstile
            key={turnstileKey}
            siteKey={turnstileSiteKey}
            onToken={setTurnstileToken}
          />
        ) : null}

        {submitError ? (
          <p className="rounded-xl border border-danger/15 bg-danger/5 px-3.5 py-2.5 text-xs leading-relaxed text-danger">
            {submitError}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="lime"
          size="lg"
          className="w-full"
          disabled={form.formState.isSubmitting || soldOut}
        >
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Registrando pedido…
            </>
          ) : (
            <>
              {soldOut ? "Sin variantes disponibles" : `${ctaLabel ?? "Pedir contraentrega"} · ${formatCOP(displayedTotalCop)}`}
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Truck className="size-3" /> Envío a todo Colombia
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="size-3" /> Garantía 30 días
          </span>
          <span className="inline-flex items-center gap-1">
            <LockKeyhole className="size-3" /> Datos protegidos
          </span>
        </div>
      </form>
    </div>
  );
}
