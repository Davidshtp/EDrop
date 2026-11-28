"use client";

/* eslint-disable @next/next/no-img-element */

import { ArrowDown, ArrowRight, Check, Menu, ShieldCheck, Truck, X } from "lucide-react";
import { useState } from "react";

import { OrderForm } from "@/components/landing/order-form";
import type { LandingWithProduct } from "@/lib/types";
import { formatCOP } from "@/lib/utils";

const CTA =
  "inline-flex min-h-[48px] items-center justify-center gap-3 rounded-full bg-[#191919] px-7 py-4 text-sm font-semibold text-white hover:bg-neutral-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black";

export function LandingView({ landing }: { landing: LandingWithProduct }) {
  const [selected, setSelected] = useState(0);
  const [menu, setMenu] = useState(false);

  const product = landing.product;
  const price = product.price_cop;
  const previous = product.compare_at_price_cop;
  const discount =
    typeof previous === "number" && previous > price ? previous - price : 0;
  const images = product.images.filter((image) => image.url);
  const videos = (product.videos ?? []).filter((video) => video.url);
  const main = images[selected] ?? images[0];
  const description =
    product.description && !/lorem ipsum/i.test(product.description)
      ? product.description
      : null;

  return (
    <main className="min-h-screen bg-[#f8f7f4] text-[#191919] selection:bg-[#ded8ca]">
      <header className="border-b border-black/10 bg-[#f8f7f4]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 md:px-12">
          <a href="#inicio" className="text-sm font-semibold uppercase tracking-[.22em]">
            {product.name}
          </a>
          <nav className="hidden items-center gap-8 text-sm md:flex">
            <a href="#detalles">Detalles</a>
            <a href="#galeria">Galería</a>
            <a href="#pedido">Comprar</a>
          </nav>
          <a href="#pedido" className="hidden items-center gap-2 text-sm md:flex">
            <Truck size={19} /> Pago al recibir
          </a>
          <button
            aria-label="Abrir menú"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
            className="grid h-11 w-11 place-items-center md:hidden"
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        {menu ? (
          <nav className="flex flex-col gap-4 border-t border-black/10 p-5 md:hidden">
            {[["#detalles", "Detalles"], ["#galeria", "Galería"], ["#pedido", "Comprar"]].map(
              ([href, label]) => (
                <a key={href} href={href} onClick={() => setMenu(false)}>
                  {label}
                </a>
              ),
            )}
          </nav>
        ) : null}
      </header>

      <section
        id="inicio"
        className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-8 md:grid-cols-[.85fr_1.15fr] md:gap-16 md:px-12 md:py-16"
      >
        <div>
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[.28em] text-neutral-500">
            Producto destacado
          </p>
          <h1 className="max-w-xl text-5xl font-medium leading-[.98] tracking-[-.055em] md:text-7xl">
            {product.name}
          </h1>
          <p className="mt-5 text-lg text-neutral-600">
            {product.description
              ? product.description.slice(0, 140)
              : "Un detalle que transforma tu estilo."}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <strong className="text-3xl tracking-tight md:text-4xl">
              {formatCOP(price)}
            </strong>
            {discount > 0 ? (
              <>
                <del className="text-neutral-500">{formatCOP(previous!)}</del>
                <span className="rounded-full bg-[#e8e3d9] px-3 py-1 text-xs">
                  Ahorras {formatCOP(discount)}
                </span>
              </>
            ) : null}
          </div>
          <a href="#pedido" className={`${CTA} mt-6 w-full md:w-auto`}>
            Pedir contraentrega <ArrowRight size={18} />
          </a>
          <p className="mt-3 flex items-center gap-2 text-xs text-neutral-600">
            <Truck size={16} /> Paga cuando recibas tu pedido.
          </p>
        </div>

        <div>
          {main ? (
            <div className="relative overflow-hidden rounded-[24px] bg-[#e8e6e1]">
              <img
                src={main.url}
                alt={main.alt || product.name}
                fetchPriority="high"
                className="aspect-[5/4] w-full object-cover md:aspect-square"
              />
              <span className="absolute bottom-5 left-5 rounded-full bg-white/90 px-4 py-2 text-xs tracking-widest">
                {String(selected + 1).padStart(2, "0")} /{" "}
                {String(images.length).padStart(2, "0")}
              </span>
            </div>
          ) : (
            <div className="grid aspect-square place-items-center rounded-3xl bg-neutral-200">
              Imagen no disponible
            </div>
          )}
          <div className="mt-3 flex gap-3 overflow-x-auto">
            {images.map((image, index) => (
              <button
                key={index}
                onClick={() => setSelected(index)}
                aria-label={`Ver imagen ${index + 1}`}
                aria-pressed={selected === index}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${
                  selected === index ? "border-black" : "border-transparent"
                }`}
              >
                <img
                  src={image.url}
                  alt={image.alt || product.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="border-y border-black/10 bg-white/60">
        <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-black/10 px-3 py-6 text-center text-xs md:text-sm">
          {[
            [Truck, "Pago al recibir"],
            [ShieldCheck, "Pedido protegido"],
            [Check, "Compra sencilla"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Truck;
            return (
              <div
                key={String(label)}
                className="flex flex-col items-center gap-2 px-2 md:flex-row md:justify-center"
              >
                <I size={22} strokeWidth={1.4} />
                {String(label)}
              </div>
            );
          })}
        </div>
      </div>

      <section
        id="detalles"
        className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:px-12 md:py-24"
      >
        {images[1] ? (
          <img
            src={images[1].url}
            alt={images[1].alt || product.name}
            loading="lazy"
            className="aspect-square w-full rounded-[24px] object-cover"
          />
        ) : null}
        <div>
          <p className="text-xs uppercase tracking-[.25em] text-neutral-500">
            Menos es más
          </p>
          <h2 className="mt-4 text-4xl font-medium tracking-tight md:text-6xl">
            Los detalles hacen la diferencia.
          </h2>
          <p className="mt-6 whitespace-pre-line leading-relaxed text-neutral-600">
            {description ||
              "Una forma de expresar tu personalidad sin decir una palabra. Completa tu look con un accesorio que habla por sí solo."}
          </p>
          <a
            href="#pedido"
            className="mt-7 inline-flex min-h-11 items-center gap-3 border-b border-black text-sm font-semibold"
          >
            Hazlo tuyo <ArrowDown size={16} />
          </a>
        </div>
      </section>

      <section
        id="galeria"
        className="bg-[#20201f] px-5 py-16 text-white md:px-12 md:py-24"
      >
        <div className="mx-auto max-w-6xl">
          <p className="text-xs uppercase tracking-[.25em] text-neutral-400">
            Una mirada más cercana
          </p>
          <h2 className="mt-4 text-4xl tracking-tight md:text-5xl">
            Desde cada ángulo.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {images.map((image, index) => (
              <img
                key={index}
                src={image.url}
                alt={image.alt || product.name}
                loading="lazy"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
            ))}
            {videos.map((video, index) => (
              <video
                key={index}
                src={video.url}
                controls
                playsInline
                preload="none"
                aria-label={video.alt || `Video de ${product.name}`}
                className="max-h-[640px] w-full rounded-2xl bg-black sm:col-span-2"
              />
            ))}
          </div>
        </div>
      </section>

      <section
        id="pedido"
        className="mx-auto grid max-w-6xl scroll-mt-6 gap-10 px-5 py-16 md:grid-cols-2 md:px-12 md:py-24"
      >
        <div>
          <p className="text-xs uppercase tracking-[.25em] text-neutral-500">
            Tu próximo producto
          </p>
          <h2 className="mt-4 text-5xl font-medium tracking-tight">
            Es tu momento.
          </h2>
          <p className="mt-5 text-neutral-600">
            Completa tus datos de entrega y paga al recibir.
          </p>
          {images[0] ? (
            <img
              src={images[0].url}
              alt={images[0].alt || product.name}
              loading="lazy"
              className="mt-8 aspect-[4/3] w-full rounded-2xl object-cover"
            />
          ) : null}
        </div>
        <div className="rounded-[24px] border border-black/10 bg-white p-5 md:p-8">
          <h3 className="text-2xl font-semibold">Finaliza tu pedido</h3>
          <p className="mt-2 text-sm text-neutral-500">{product.name}</p>
          <p className="my-5 text-3xl font-semibold">{formatCOP(price)}</p>
          <OrderForm
            product={product}
            landingSlug={landing.slug}
            ctaLabel="Pedir contraentrega"
          />
        </div>
      </section>

      <footer className="border-t border-black/10 px-5 py-8 pb-28 text-center text-xs text-neutral-500 md:pb-8">
        {product.name} · Colombia
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-black/10 bg-[#f8f7f4] p-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <div>
          <p className="text-xs text-neutral-500">Pago al recibir</p>
          <strong>{formatCOP(price)}</strong>
        </div>
        <a href="#pedido" className={`${CTA} px-5 py-3`}>
          Pedir ahora <ArrowRight size={16} />
        </a>
      </div>
    </main>
  );
}