"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Bell, Mail, MessageCircle, Save, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/api/errors";
import { getSettings, updateSettings } from "@/lib/api/settings";
import { settingsSchema, type SettingsInput } from "@/lib/schemas";

const DEFAULTS: SettingsInput = {
  brand_name: "EDrop",
  notification_email: "",
  whatsapp_number: "",
};

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: DEFAULTS,
  });

  useEffect(() => {
    let cancelled = false;
    getSettings()
      .then((settings) => {
        if (cancelled || !settings) return;
        form.reset({
          brand_name: settings.brand_name,
          notification_email: settings.notification_email,
          whatsapp_number: settings.whatsapp_number,
        });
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
  }, [form]);

  async function onSubmit(values: SettingsInput) {
    setSaving(true);
    setError(null);
    try {
      await updateSettings(values);
      toast.success("Ajustes guardados.");
    } catch (caught) {
      const message = getErrorMessage(caught);
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6">
          <div className="mb-6">
            <h2 className="text-sm font-semibold">Datos de la operación</h2>
            <p className="mt-1 text-xs text-muted">
              Se usan en los correos de pedido y en la confirmación por WhatsApp.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="brand_name">
                <Store className="mr-1 inline size-3" /> Nombre de la marca
              </Label>
              <Input
                id="brand_name"
                placeholder="EDrop"
                {...form.register("brand_name")}
              />
              <FieldError message={form.formState.errors.brand_name?.message} />
            </div>

            <div>
              <Label htmlFor="notification_email">
                <Bell className="mr-1 inline size-3" /> Correo para pedidos nuevos
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
                <Input
                  id="notification_email"
                  type="email"
                  placeholder="pedidos@tumarca.com"
                  className="pl-10"
                  {...form.register("notification_email")}
                />
              </div>
              <FieldError
                message={form.formState.errors.notification_email?.message}
              />
              {!form.formState.errors.notification_email ? (
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  Cada pedido nuevo dispara un webhook de Supabase. La Edge Function
                  envía el correo con Resend.
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="whatsapp_number">
                <MessageCircle className="mr-1 inline size-3" /> WhatsApp del negocio
              </Label>
              <Input
                id="whatsapp_number"
                placeholder="+573001234567"
                {...form.register("whatsapp_number")}
              />
              <FieldError
                message={form.formState.errors.whatsapp_number?.message}
              />
              {!form.formState.errors.whatsapp_number ? (
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  Formato internacional. Se usa como referencia para el equipo de
                  confirmación.
                </p>
              ) : null}
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-xl border border-danger/15 bg-danger/5 px-3.5 py-2.5 text-xs text-danger">
              {error}
            </p>
          ) : null}

          <div className="mt-6 flex justify-end">
            <Button type="submit" variant="lime" disabled={saving}>
              {saving ? <Spinner /> : <Save className="size-4" />}
              {saving ? "Guardando…" : "Guardar ajustes"}
            </Button>
          </div>
      </section>
    </form>
  );
}
