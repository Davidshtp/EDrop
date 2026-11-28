"use client";

import { Loader2, ShieldAlert, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/admin/auth-provider";

function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper">
      <div className="flex flex-col items-center gap-4">
        <div className="grid size-12 place-items-center rounded-2xl bg-ink text-lime">
          <Loader2 className="size-5 animate-spin" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          Abriendo el panel
        </p>
      </div>
    </div>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const { loading, session, isAdmin, configError, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !configError && !session) {
      router.replace("/admin/login/");
    }
  }, [loading, configError, session, router]);

  if (configError) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper px-6">
        <div className="max-w-md rounded-2xl border border-ink/10 bg-white p-8 shadow-soft">
          <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-warning/10 text-warning">
            <WifiOff className="size-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">
            Falta conectar Supabase
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Agrega <code className="rounded bg-ink/5 px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            y{" "}
            <code className="rounded bg-ink/5 px-1.5 py-0.5">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            en tu archivo <code className="rounded bg-ink/5 px-1.5 py-0.5">.env.local</code> y
            vuelve a compilar.
          </p>
        </div>
      </div>
    );
  }

  if (loading || !session) return <FullScreenLoader />;

  if (!isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper px-6">
        <div className="max-w-md rounded-2xl border border-ink/10 bg-white p-8 shadow-soft">
          <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-danger/10 text-danger">
            <ShieldAlert className="size-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">
            Esta cuenta no es administradora
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Tu sesión existe, pero el correo no está en la lista de administradores.
            Agrega el usuario en <code className="rounded bg-ink/5 px-1.5 py-0.5">admin_users</code>{" "}
            desde Supabase.
          </p>
          <Button className="mt-6" variant="outline" onClick={() => void signOut()}>
            Cerrar sesión
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
