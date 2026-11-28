"use client";

import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/admin/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

export default function LoginPage() {
  const { signIn, isAdmin, loading, configError } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && isAdmin) router.replace("/admin/");
  }, [loading, isAdmin, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await signIn(email, password);
      toast.success("Bienvenido de vuelta.");
      router.replace("/admin/");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No pudimos iniciar sesión.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between bg-ink p-12 text-paper lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-lg bg-paper text-ink">
            <span className="font-display text-lg font-bold leading-none">E</span>
          </div>
          <p className="text-sm font-bold tracking-[0.2em]">EDROP</p>
        </div>

        <div className="max-w-md">
          <h1 className="font-display text-5xl leading-[1.02] tracking-tight text-balance">
            Un producto.
            <br />
            Una landing.
            <br />
            <span className="text-lime">Todo bajo control.</span>
          </h1>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-paper/50">
            Publica landings, recibe pedidos de contraentrega y mueve cada orden
            desde la confirmación por WhatsApp hasta la guía de Dropi.
          </p>
        </div>

        <p className="text-[10px] uppercase tracking-[0.18em] text-paper/30">
          Supabase · Cloudflare Pages · Dropi
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="grid size-9 place-items-center rounded-lg bg-ink text-paper">
              <span className="font-display text-lg font-bold leading-none">E</span>
            </div>
            <p className="text-sm font-bold tracking-[0.18em]">EDROP</p>
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
            Acceso privado
          </p>
          <h2 className="mt-2 font-display text-3xl tracking-tight">
            Entra al panel
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Usa la cuenta administradora que registraste en Supabase.
          </p>

          {configError ? (
            <div className="mt-6 rounded-xl border border-warning/20 bg-warning/5 p-4 text-xs leading-relaxed text-warning">
              Falta configurar Supabase en <code>.env.local</code>. Agrega la URL y
              la anon key para habilitar el acceso.
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <Label htmlFor="email">Correo</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="tu@correo.com"
                  className="pl-10"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  className="pl-10 pr-11"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition-colors hover:text-ink"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error ? (
              <p className="rounded-xl border border-danger/15 bg-danger/5 px-3.5 py-2.5 text-xs leading-relaxed text-danger">
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={submitting || configError}
            >
              {submitting ? (
                <>
                  <Spinner /> Entrando…
                </>
              ) : (
                <>
                  Entrar al panel <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-muted">
            © {new Date().getFullYear()} EDrop. Todos los derechos reservados.
          </p>
        </div>
      </section>
    </div>
  );
}
