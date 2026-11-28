"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { ProductEditor } from "@/components/admin/product-editor";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function EditProductContent() {
  const searchParams = useSearchParams();
  const productId = searchParams.get("id");

  if (!productId) {
    return (
      <div className="rounded-2xl border border-ink/10 bg-white p-8 text-center shadow-soft">
        <p className="text-sm font-semibold">Falta el identificador del producto.</p>
        <p className="mt-1 text-xs text-muted">
          Abre esta página desde el listado de productos.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/admin/products/">
            <ArrowLeft className="size-4" /> Volver a productos
          </Link>
        </Button>
      </div>
    );
  }

  return <ProductEditor mode="edit" productId={productId} />;
}

export default function EditProductPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-[520px] rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      }
    >
      <EditProductContent />
    </Suspense>
  );
}
