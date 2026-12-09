"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Droplets, Leaf, LockKeyhole, PackageCheck, Sparkles, Truck, X } from "lucide-react";
import { OrderForm } from "@/components/landing/order-form";
import { getLandingBySlug } from "@/lib/api/landings";
import { KOJIC_S10_OFFERS, KOJIC_S10_SLUG as SLUG } from "@/lib/order-pricing";
import { getSessionId, getUtmParams, trackLandingEvent } from "@/lib/tracking";
import type { LandingWithProduct } from "@/lib/types";
import { formatCOP } from "@/lib/utils";
import { comboPhotos, localGallery, results } from "./local-media";
import { reviews, faqs } from "./customer-content";
import s from "./page.module.css";
import { ProductVideo } from "./product-video";

const zones = ["Axilas", "Entrepierna y muslos", "Cuello", "Rodillas y codos", "Rostro", "Zona trasera / glúteos"];
const ingredients = [
  ["01", "Ácido kójico", "El protagonista de una rutina enfocada en la apariencia de las manchas y un tono más uniforme."],
  ["02", "Cúrcuma", "Un toque botánico para acompañar una piel de aspecto luminoso."],
  ["03", "Retinol", "Cuidado enfocado en la renovación y la textura de la piel."],
  ["04", "Colágeno + niacinamida", "Una combinación para una piel de apariencia firme, suave y uniforme."],
  ["05", "Aceites naturales", "Cuidado y suavidad con un fresco aroma a naranja."],
];
const steps = [
  ["Humedece", "Moja la zona a tratar con agua tibia."],
  ["Espuma", "Frota la barra entre las manos hasta formar una espuma cremosa."],
  ["Aplica", "Masajea suavemente. Evita esponjas ásperas y la fricción intensa."],
  ["Deja actuar", "Sigue el tiempo de contacto indicado en el empaque y ajusta el uso a la tolerancia de tu piel."],
  ["Enjuaga", "Retira con abundante agua y completa tu rutina de hidratación y protección solar."],
];

export default function Page() {
  const [landing, setLanding] = useState<LandingWithProduct | null>(null);
  const [status, setStatus] = useState("loading");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(0);
  const [quantity, setQuantity] = useState(3);
  const [orderOpen, setOrderOpen] = useState(false);
  const tracked = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let active = true;
    getLandingBySlug(SLUG).then(data => {
      if (!active) return;
      const available = data?.product.status === "active" ? data : null;
      setLanding(available); setStatus(available ? "ready" : "missing");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [retry]);
  useEffect(() => {
    if (!landing || tracked.current) return;
    tracked.current = true;
    trackLandingEvent({ landingSlug: SLUG, eventType: "page_view", sessionId: getSessionId(), utm: getUtmParams() });
  }, [landing]);
  useEffect(() => {
    if (!orderOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [orderOpen]);

  function openOrder() {
    dialogRef.current?.showModal();
    setOrderOpen(true);
  }
  if (!landing || status !== "ready") return <main className={`${s.page} ${s.state}`} aria-busy={status === "loading"}><Sparkles size={40} /><h1>{status === "loading" ? "Preparando tu rutina…" : status === "error" ? "No pudimos cargar el producto" : "Producto no disponible"}</h1><p>{status === "loading" ? "Un momento, por favor." : status === "error" ? "Revisa tu conexión e intenta otra vez." : "Esta landing aún no está publicada o el producto no está activo."}</p>{status === "error" && <button className={s.cta} onClick={() => { setStatus("loading"); setRetry(value => value + 1); }}>Reintentar</button>}</main>;

  const { product } = landing;
  const images = [...product.images, ...localGallery].filter(image => image.url);
  const current = images[selected] ?? images[0];
  const offer = KOJIC_S10_OFFERS.find(item => item.quantity === quantity)!;
  const previousPrices = [product.compare_at_price_cop ?? 109900, (product.compare_at_price_cop ?? 109900) * 2, KOJIC_S10_OFFERS[0].totalCop * 3];

  return <main className={s.page}>
    <div className={s.announcement}><Truck size={15} aria-hidden="true" /> ENVÍO GRATIS A TODA COLOMBIA · PAGO CONTRA ENTREGA AL RECIBIR</div>
    <header className={s.brand}><span>KOJIC<span className={s.brandAccent}> S10</span><small>EL ARTE DE CUIDAR TU PIEL</small></span><span className={s.brandNote}><Leaf size={17} /> Tu momento de cuidado.</span></header>
    <section className={s.hero}>
      <div className={s.visual}>
        <div className={s.gallery}>
          <span className={s.galleryBadge}>TU RUTINA, MÁS LUMINOSA</span>
          {current ? <img className={s.mainImage} src={current.url} alt={current.alt || product.name} fetchPriority="high" /> : <div className={s.noImage}><Droplets size={64} /><span>{product.name}</span></div>}
          {images.length > 1 && <div className={s.galleryControls}><button aria-label="Foto anterior" onClick={() => setSelected((selected + images.length - 1) % images.length)}><ChevronLeft /></button><span>{selected + 1} / {images.length}</span><button aria-label="Siguiente foto" onClick={() => setSelected((selected + 1) % images.length)}><ChevronRight /></button></div>}
        </div>
        <div className={s.thumbnails} aria-label="Galería del producto">{images.map((image, index) => <button key={image.url} aria-label={`Ver imagen ${index + 1}`} aria-pressed={selected === index} onClick={() => setSelected(index)}><img src={image.url} alt="" loading="lazy" /></button>)}</div>
        <div className={s.visualCopy}><span className={s.eyebrow}>UN PEQUEÑO RITUAL. UN NUEVO COMIENZO.</span><h2>Vuelve a sentirte<br /><em>bien en tu piel.</em></h2><p>Rostro y cuerpo. Una barra para acompañar tu rutina de cuidado, todos los días.</p><div className={s.trust}><span><Truck /> Envío gratis</span><span><PackageCheck /> Pagas al recibir</span><span><LockKeyhole /> Compra segura</span></div></div>
      </div>
      <div className={s.heroCopy}>
        <p className={s.rating}><span aria-label="5 estrellas">★★★★★</span> 4.9/5 <small>(+1.450 clientes en Colombia)</small></p>
        <p className={s.eyebrow}>CUIDADO DIARIO · ROSTRO Y CUERPO</p>
        <h1>{product.name}</h1>
        <div className={s.description}>
          <p><strong>Somos el #1 en jabón aclarante.</strong> Dale a tu piel una rutina enfocada en lo que quieres mejorar: manchas oscuras, tono desigual y falta de luminosidad. Kojic S10 reúne ácido kójico, cúrcuma, retinol y colágeno en una sola barra, pensada para acompañar el cuidado diario de tu rostro y cuerpo.</p>
          <p>Su propuesta combina el cuidado de las zonas pigmentadas con una piel de apariencia más suave y uniforme. Incorpóralo a tu rutina de limpieza y dale continuidad a tu cuidado, sin sumar pasos complicados: <strong>un pequeño hábito diario para sentirte mejor en tu piel.</strong></p>
        </div>
        <div className={s.unitPrice} aria-label="Precio de una unidad">
          <span className={s.unitPriceLabel}>EMPIEZA CON 1 JABÓN · BARRA DE 100 G</span>
          <div className={s.unitPriceAmount}><strong>{formatCOP(KOJIC_S10_OFFERS[0].totalCop)}</strong><span>COP / unidad</span></div>
          {product.compare_at_price_cop !== null && product.compare_at_price_cop > KOJIC_S10_OFFERS[0].totalCop && <p>Antes <del>{formatCOP(product.compare_at_price_cop)}</del><span className={s.saving}>Ahorras {formatCOP(product.compare_at_price_cop - KOJIC_S10_OFFERS[0].totalCop)}</span></p>}
          <span className={s.unitPriceNote}>Envío gratis. Lo recibes primero, lo pagas después.</span>
        </div>
        <div className={s.mint}><Check size={16} /> Envío gratis · Sin pagos anticipados</div>
        <div id="pedido" className={s.order}>
          <fieldset className={s.offers}><legend>Elige tu ritual de cuidado</legend><p>Más jabones, mejor precio por unidad.</p>
            {KOJIC_S10_OFFERS.map((item, index) => <label key={item.quantity} className={s.offer}>
              <input type="radio" name="combo" value={item.quantity} checked={quantity === item.quantity} onChange={() => setQuantity(item.quantity)} />
              <span className={s.offerBody}>{index > 0 && <span className={s.offerTag}>{index === 1 ? "MÁS VENDIDO · OFERTA 2×1" : "MEJOR PRECIO · TRATAMIENTO COMPLETO"}</span>}<span className={s.offerRow}>{comboPhotos[item.quantity] && <img src={comboPhotos[item.quantity]!.url} alt={comboPhotos[item.quantity]!.alt} />}<span><strong>{item.quantity} {item.quantity === 1 ? "Jabón" : "Jabones"} Kojic S10</strong><small>{index === 0 ? "Barra de 100 g" : `${formatCOP(item.totalCop / item.quantity)} c/u`}</small></span><span className={s.offerPrice}><b>{formatCOP(item.totalCop)}</b><del>{formatCOP(previousPrices[index])}</del></span></span><span className={s.saving}>Ahorras {formatCOP(previousPrices[index] - item.totalCop)}{index === 0 ? " · 36% OFF" : ""}</span></span>
            </label>)}
          </fieldset>
          <button type="button" className={`${s.cta} ${s.orderButton}`} onClick={openOrder} aria-haspopup="dialog">PEDIR CONTRA ENTREGA AHORA <ArrowRight size={18} /></button>
          <p className={s.payment}><LockKeyhole size={15} /> No pagas nada hoy. Pagas en efectivo al recibir en la puerta de tu casa.</p>
        </div>
      </div>
    </section>
    <div className={s.ribbon}><span>Una rutina sencilla</span><Sparkles /><span>Un momento para ti</span><Sparkles /><span>Rostro + cuerpo</span></div>
    <section className={s.section}><div className={s.heading}><p className={s.eyebrow}>CONÓCELO EN MOVIMIENTO</p><h2>Textura que se ve.<br /><em>Cuidado que se siente.</em></h2><p>Descubre la barra, su espuma y cómo incorporarla a tu rutina.</p></div><div className={s.reels}>{(product.videos ?? []).slice(0, 3).map((video, index) => <figure key={video.url}><ProductVideo video={video} index={index} /><figcaption>{["Tu nuevo ritual", "Espuma y textura", "Cuidado en cada uso"][index] ?? "Conoce el producto"}</figcaption></figure>)}</div></section>
    <section className={`${s.section} ${s.cream}`}><div className={s.heading}><p className={s.eyebrow}>MÁS ALLÁ DEL ROSTRO</p><h2>¿Dónde funciona mejor?</h2><p>Un ritual de cuidado para las zonas que también merecen atención.</p></div><div className={s.zones}>{zones.map((zone, index) => <article key={zone}><span>0{index + 1}</span><Droplets aria-hidden="true" /><h3>{zone}</h3><p>{index === 4 ? "Manchas de sol y marcas de acné" : "Cuidado del tono y la textura"}</p></article>)}</div><p className={s.note}>Solo uso externo. Evita mucosas y zonas irritadas; sigue las indicaciones del producto.</p></section>
    <section className={s.section}><div className={s.heading}><p className={s.eyebrow}>CADA PIEL TIENE SU RITMO</p><h2>Pequeños cambios.<br /><em>Una rutina constante.</em></h2><p>Comparativos de evolución en rodillas, cuello, codos y axilas.</p></div><div className={s.resultGrid}>{results.length ? results.map(result => <article key={result.zone}><div className={s.comparison}>{[result.before, result.after].map((photo, index) => <figure key={photo.url}><img src={photo.url} alt={photo.alt} loading="lazy" /><figcaption>{index === 0 ? "Día 1" : `Día ${result.day}`}</figcaption></figure>)}</div><h3>{result.zone}</h3></article>) : <figure className={s.resultsCollage}><img src="/jabon-kojic-s10/antes_y_despues.webp" alt="Comparativo de antes y después en rodillas, codos, cuello y axilas, con los días de seguimiento indicados en cada fotografía" width={732} height={733} loading="lazy" decoding="async" /></figure>}</div><p className={s.note}>Los resultados son variables. Ningún comparativo garantiza el mismo resultado para todas las personas.</p></section>
    <section className={`${s.section} ${s.cream}`}><div className={s.heading}><p className={s.eyebrow}>DETRÁS DE CADA BURBUJA</p><h2>Ingredientes con propósito.</h2></div><div className={s.ingredients}>{ingredients.map(([number, title, detail]) => <article key={title}><span>{number}</span><h3>{title}</h3><p>{detail}</p></article>)}</div><div className={s.seals}><span>♡ Cruelty Free</span><span>♧ 100% Vegano</span><span>Sin parabenos ni SLS/SLES</span><span>Para todo tipo de piel*</span></div><p className={s.note}>*La tolerancia es individual. Consulta la composición y las indicaciones del empaque.</p></section>
    <section className={s.section}><div className={s.heading}><p className={s.eyebrow}>TU GUÍA RÁPIDA DE USO</p><h2>Cinco pasos.<br /><em>Un momento para ti.</em></h2></div><ol className={s.steps}>{steps.map(([title, detail], index) => <li key={title}><span>{index + 1}</span><h3>{title}</h3><p>{detail}</p></li>)}</ol></section>
    <section className={`${s.section} ${s.wine}`}><div className={s.heading}><p className={s.eyebrow}>LA CONSTANCIA ES PARTE DEL CUIDADO</p><h2>Tu camino hacia una<br /><em>piel más luminosa.</em></h2></div><div className={s.timeline}>{[["Semana 1", "Limpieza y suavidad", "Observa cómo se siente tu piel y su tolerancia a la rutina."], ["Semanas 2–3", "Textura y luminosidad", "Da continuidad al cuidado y registra tu evolución."], ["Semanas 4–6", "Cuidado del tono", "Compara la apariencia de las zonas con la misma luz."], ["Semana 8+", "Mantén tu ritual", "El combo de 3 acompaña una rutina prolongada."]].map(([time, title, detail]) => <article key={time}><span>{time}</span><h3>{title}</h3><p>{detail}</p></article>)}</div><p className={s.note}>Etapas orientativas de seguimiento, no plazos garantizados de aclarado.</p></section>
    <section className={s.section}><div className={s.heading}><p className={s.eyebrow}>ELIGE EL CUIDADO QUE BUSCAS</p><h2>Más que una limpieza diaria.</h2></div><div className={s.tableWrap}><table><caption>Enfoque de cuidado: Kojic S10 y jabón tradicional</caption><thead><tr><th>Tu rutina</th><th>Kojic S10</th><th>Jabón tradicional</th></tr></thead><tbody>{[["Luminosidad", "Piel radiante desde la semana 1", "Opaca y sin brillo natural"], ["Apariencia de las manchas", "Aclara y unifica el tono", "No actúa sobre manchas"], ["Suavidad e hidratación", "Hidrata sin resecar (efecto glow)", "Reseca y acartona la piel"], ["Limpieza de grasa e impurezas", "Controla grasa y brotes de acné", "Solo limpieza superficial"], ["Rostro y cuerpo", "Apto para rostro, axilas e íntima", "Irrita zonas sensibles"]].map(([feature, kojic, traditional]) => <tr key={feature}><th scope="row">{feature}</th><td><strong className={s.comparisonCheck}>✓</strong> {kojic}</td><td className={s.traditional}><span className={s.comparisonCross}>✕</span> {traditional}</td></tr>)}</tbody></table></div></section>
    <section className={`${s.section} ${s.cream}`} aria-labelledby="reviews-title">
      <div className={s.heading}><p className={s.eyebrow}>NUESTRA COMUNIDAD</p><h2 id="reviews-title">Lo que dicen nuestros clientes en Colombia</h2><p className={s.reviewRating}><span className={s.reviewStars} aria-label="5 estrellas">★★★★★</span> <strong>4.9 / 5</strong> basado en +1.450 compras verificadas.</p></div>
      <div className={s.reviewGrid}>{reviews.map(review => <article key={review.name} className={s.reviewCard}>
        <span className={s.resultBadge}>✓ {review.badge}</span>
        <span className={s.reviewZone}>{review.zone}</span>
        <span className={s.reviewStars} aria-label="5 estrellas">★★★★★</span>
        <p className={s.reviewSubtitle}>{review.subtitle}</p>
        <h3>“{review.title}”</h3>
        <blockquote>“{review.quote}”</blockquote>
        <footer><strong>{review.name} · {review.city}</strong><span>✓ Compra Verificada</span></footer>
      </article>)}</div>
    </section>
    <section className={`${s.section} ${s.cream} ${s.faq}`}><div className={s.heading}><p className={s.eyebrow}>COMPRA CON TRANQUILIDAD</p><h2>Resolvemos tus dudas.</h2></div>{faqs.map(({ question, answer }) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</section>
    <section className={s.closing}><p className={s.eyebrow}>TU PRÓXIMO RITUAL EMPIEZA AQUÍ</p><h2>Un momento de cuidado.<br /><em>Todos los días.</em></h2><p>{quantity} {quantity === 1 ? "jabón" : "jabones"} · {formatCOP(offer.totalCop)} · Envío gratis</p><button className={s.cta} onClick={openOrder} aria-haspopup="dialog">QUIERO MI COMBO <ArrowRight size={18} /></button><small>No pagas nada hoy. Pagas al recibir.</small></section>
    <footer className={s.footer}>KOJIC S10 <span>Cuidado diario · Colombia</span></footer>
    <div className={s.sticky}><span><small>{quantity} {quantity === 1 ? "jabón" : "jabones"} · Envío gratis</small><strong>{formatCOP(offer.totalCop)}</strong></span><button className={s.cta} onClick={openOrder} aria-haspopup="dialog">Pedir al recibir <ArrowRight size={17} /></button></div>
    <dialog ref={dialogRef} className={s.orderModal} aria-labelledby="order-modal-title" aria-describedby="order-modal-description" onClose={() => setOrderOpen(false)}>
      <div className={s.modalHeader}>
        <div><h2 id="order-modal-title">Completa tu pedido</h2><p id="order-modal-description">{quantity} {quantity === 1 ? "jabón" : "jabones"} · {formatCOP(offer.totalCop)} · Envío gratis</p></div>
        <button type="button" className={s.modalClose} aria-label="Cerrar formulario de pedido" onClick={() => dialogRef.current?.close()}><X size={22} /></button>
      </div>
      <div className={s.form}><OrderForm product={product} landingSlug={SLUG} quantity={quantity} totalCop={offer.totalCop} ctaLabel="PEDIR CONTRA ENTREGA AHORA" /></div>
      <p className={s.payment}><LockKeyhole size={15} /> No pagas nada hoy. Pagas en efectivo al recibir en la puerta de tu casa.</p>
    </dialog>
  </main>;
}
