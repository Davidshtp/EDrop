export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper px-5">
      <div className="max-w-md text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-ink text-lime">
          <span className="font-display text-xl font-bold leading-none">E</span>
        </div>
        <p className="mt-6 font-mono text-xs uppercase tracking-[0.2em] text-muted">
          404
        </p>
        <h1 className="mt-2 font-display text-3xl tracking-tight">
          Esta página no está disponible.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          La oferta terminó o no está activa en este momento. Gracias por tu
          interés.
        </p>
        <p className="mt-6 text-[10px] uppercase tracking-[0.18em] text-muted">
          EDrop · Pago contraentrega
        </p>
      </div>
    </div>
  );
}