"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { AudioLines, BatteryCharging, Bluetooth, Check, ChevronDown, Droplets, PackageCheck, MessageCircle, Wallet, Truck, Backpack } from "lucide-react";
import { OrderForm } from "@/components/landing/order-form";
import { getLandingBySlug } from "@/lib/api/landings";
import { getSessionId, getUtmParams, trackLandingEvent } from "@/lib/tracking";
import type { LandingWithProduct } from "@/lib/types";
import { formatCOP } from "@/lib/utils";
import styles from "./page.module.css";

const SLUG = "jbl-xtreme-4";

export default function Page() {
  const [landing, setLanding] = useState<LandingWithProduct | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState(0);
  const [selectedVariantName, setSelectedVariantName] = useState<string | null>(null);
  const [orderVisible, setOrderVisible] = useState(false);
  const tracked = useRef(false);
  const orderRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    getLandingBySlug(SLUG).then((data) => {
      if (!active) return;
      setLanding(data);
      setStatus(data ? "ready" : "missing");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (!landing || tracked.current) return;
    tracked.current = true;
    trackLandingEvent({ landingSlug: SLUG, eventType: "page_view", sessionId: getSessionId(), utm: getUtmParams() });
  }, [landing]);

  useEffect(() => {
    const element = orderRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setOrderVisible(entry.isIntersecting), { threshold: 0 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [landing]);

  if (status !== "ready" || !landing) {
    return <main className={`${styles.page} ${styles.state}`} data-landing-page aria-busy={status === "loading"}>
      <AudioLines size={48} aria-hidden="true" />
      <h1>{status === "loading" ? "Preparando el sonido…" : status === "error" ? "No pudimos cargar el producto" : "Producto no disponible"}</h1>
      <p>{status === "loading" ? "Un momento, por favor." : status === "error" ? "Revisa tu conexión y vuelve a intentarlo." : "Esta landing todavía no está publicada o el producto no está disponible."}</p>
      {status === "error" && <button className={styles.cta} onClick={() => { setStatus("loading"); setRetry(value => value + 1); }}>Reintentar</button>}
    </main>;
  }

  const { product } = landing;
  const images = product.images.filter(image => image.url);
  const current = images[selected] ?? images[0];
  const previous = product.compare_at_price_cop;
  const saving = previous && previous > product.price_cop ? previous - product.price_cop : 0;
  // Keep technical values tied to the live catalog, rather than a second product record.
  const bluetooth = product.description.match(/Bluetooth\s+(\d+(?:\.\d+)?)/i)?.[1];
  const battery = product.description.match(/(\d+\s*[-–]\s*\d+)\s*horas/i)?.[1];
  const features = [
    ...(bluetooth ? [{ icon: Bluetooth, title: `Bluetooth ${bluetooth}`, detail: "Conecta tu celular y reproduce tus playlists sin un cable de audio." }] : []),
    ...(battery ? [{ icon: BatteryCharging, title: `${battery} horas de música`, detail: "Autonomía indicada en la ficha. El tiempo de uso varía según el volumen y las condiciones de reproducción." }] : []),
    ...(/salpicaduras/i.test(product.description) ? [{ icon: Droplets, title: "Resiste salpicaduras", detail: "Para acompañar tus planes cotidianos. La resistencia a salpicaduras no implica que puedas sumergirlo." }] : []),
    ...(/correa/i.test(product.description) ? [{ icon: Backpack, title: "Llévalo con su correa", detail: "Un diseño portátil para pasar del plan en casa a la próxima salida." }] : []),
    ...(/bajos profundos/i.test(product.description) ? [{ icon: AudioLines, title: "Bajos con presencia", detail: "Sonido envolvente y detalles nítidos, según la descripción del producto. Dale espacio a tus canciones favoritas." }] : []),
    ...(/carga rápida/i.test(product.description) ? [{ icon: BatteryCharging, title: "Carga rápida", detail: "Recarga la batería antes de tu próximo plan. Consulta las indicaciones de carga de la unidad que recibes." }] : []),
  ];

  return <main className={styles.page} data-landing-page>
    <div className={styles.announcement}>ENVÍO GRATIS + PAGO CONTRAENTREGA EN TODA COLOMBIA</div>
    <header className={styles.header}>
      <a href="#inicio" className={styles.brand} aria-label="EDrop, inicio"><AudioLines aria-hidden="true" /> EDROP<span> / AUDIO</span></a>
      <nav aria-label="Navegación del producto"><a href="#detalles">Detalles</a><a href="#pedido">Pedir ahora</a></nav>
    </header>

    <section id="inicio" className={styles.hero}>
      <div className={styles.intro}>
        <p className={styles.eyebrow}>DALE PLAY A TU PRÓXIMO PLAN</p>
        <h1>QUE SUENE.<br /><span>DONDE SEA.</span></h1>
        <p className={styles.productName}>{product.name}</p>
        <div className={styles.priceSpotlight}>
          <p className={styles.priceLabel}>PRECIO TOTAL · ENVÍO GRATIS</p>
          <div className={styles.price}><strong>{formatCOP(product.price_cop)}</strong>{saving > 0 && <del>{formatCOP(previous!)}</del>}</div>
          <p className={styles.priceTerms}>{saving > 0 ? `Ahorras ${formatCOP(saving)} · ` : ""}Pagas al recibir</p>
        </div>
        <p className={styles.lead}>Tu playlist merece salir contigo. Haz de cualquier encuentro un buen momento.</p>
        <div className={styles.purchase}>
          <a href="#pedido" className={styles.cta}>Lo quiero · pagar al recibir</a>
          <p className={styles.payment}><Check size={16} aria-hidden="true" /> Envío totalmente gratis. Paga al recibir.</p>
          <div className={styles.deliveryNote}><Truck size={20} aria-hidden="true" /><p><strong>Envío gratis a toda Colombia</strong><span>Pago contraentrega. Entrega estimada en 3–4 días desde la confirmación, según destino.</span></p></div>
        </div>
      </div>
      <div className={styles.gallery}>
        <div className={styles.galleryTop}><span>EL PROTAGONISTA DEL PLAN</span><AudioLines aria-hidden="true" /></div>
        <div className={styles.photo}>
          {current ? <img src={current.url} alt={current.alt || product.name} fetchPriority="high" /> : <div className={styles.noImage}><AudioLines size={80} /><span>{product.name}</span></div>}
        </div>
        <div className={styles.galleryBottom}>
          <span>Todos los ángulos.<br /><b>El mismo ritmo.</b></span>
          <div className={styles.thumbnails} aria-label="Fotos del producto">
            {images.map((image, index) => <button key={`${image.url}-${index}`} aria-label={`Ver foto ${index + 1} de ${product.name}`} aria-pressed={selected === index} onClick={() => setSelected(index)}><img src={image.url} alt="" loading="lazy" /></button>)}
          </div>
        </div>
      </div>
    </section>

    <div className={styles.band} aria-hidden="true"><span>TU MÚSICA</span><AudioLines /><span>TU GENTE</span><AudioLines /><span>TU MOMENTO</span></div>

    {features.length > 0 && <section className={styles.features} aria-labelledby="features-title">
      <p className={styles.eyebrow}>PEQUEÑOS DETALLES. GRANDES PLANES.</p>
      <h2 id="features-title">Más que darle play.</h2>
      <p className={styles.featureIntro}>Conoce lo que ofrece esta versión y encuentra tu razón para llevarla contigo.</p>
      <div className={styles.featureGrid}>{features.map(({ icon: Icon, title, detail }) => <article key={title}><span className={styles.featureIcon}><Icon size={25} aria-hidden="true" /></span><h3>{title}</h3><p>{detail}</p></article>)}</div>
    </section>}

    <section id="detalles" className={styles.details}>
      <div><p className={styles.eyebrow}>CONÓCELO DE CERCA</p><h2>El plan cambia.<br /><span>Tu ritmo sigue.</span></h2><p className={styles.lead}>En casa, con amigos o en tu próxima escapada. Elige la música; el resto es disfrutar.</p>
        {images[1] && <div className={styles.detailPhoto}><img src={images[1].url} alt={images[1].alt || `Detalle de ${product.name}`} loading="lazy" /></div>}
      </div>
      <div className={styles.specification}><span className={styles.tag}>FICHA DEL PRODUCTO</span><h3>{product.name}</h3><div className={styles.description}>{product.description || "Consulta los detalles del producto al confirmar tu pedido."}</div><a className={styles.textLink} href="#pedido">Este es el mío <ChevronDown size={18} aria-hidden="true" /></a></div>
    </section>

    {(product.videos ?? []).length > 0 && <section className={styles.videos} aria-label="Videos del producto">{product.videos!.map(video => <video key={video.url} src={video.url} aria-label={video.alt || product.name} controls preload="none" playsInline />)}</section>}

    <section className={styles.lifestyle} aria-labelledby="lifestyle-title">
      {images[2] && <div className={styles.lifestylePhoto}><img src={images[2].url} alt={images[2].alt || `Otra vista de ${product.name}`} loading="lazy" /></div>}
      <div><p className={styles.eyebrow}>UNA PLAYLIST PARA CADA MOMENTO</p><h2 id="lifestyle-title">Ponle música<br /><span>a lo de siempre.</span></h2>
        <ul className={styles.useCases}><li><strong>La tarde en casa</strong><p>Tu selección favorita mientras cocinas, descansas o desconectas de la rutina.</p></li><li><strong>La reunión con amigos</strong><p>Ese tema que todos conocen. Esa conversación que se alarga. Tú eliges el ambiente.</p></li><li><strong>La próxima escapada</strong><p>Hazle espacio en tu plan y lleva contigo las canciones que te acompañan.</p></li></ul>
        <a className={styles.cta} href="#pedido">Quiero música en mi próximo plan</a>
      </div>
    </section>

    <section id="pedido" ref={orderRef} className={styles.order}>
      <div className={styles.orderCopy}><p className={styles.eyebrow}>EL SIGUIENTE PLAN EMPIEZA AQUÍ</p><h2>Dale play.<br /><span>Hazlo tuyo.</span></h2><p>Envío totalmente gratis y pago contraentrega en toda Colombia. Completa tus datos; confirmamos por WhatsApp y pagas cuando recibes tu pedido.</p>
        <ol className={styles.steps}>
          <li><MessageCircle aria-hidden="true" /><div><strong>Déjanos tus datos</strong><p>Usa el celular en el que recibes WhatsApp.</p></div></li>
          <li><PackageCheck aria-hidden="true" /><div><strong>Confirmamos contigo</strong><p>Revisamos tu pedido y los datos de entrega.</p></div></li>
          <li><Truck aria-hidden="true" /><div><strong>Recíbelo en tu puerta</strong><p>Envío sin costo a toda Colombia. Entrega estimada de 3–4 días desde la confirmación, según destino y operación de la transportadora.</p></div></li>
          <li><Wallet aria-hidden="true" /><div><strong>Paga al recibir</strong><p>Ten listo el valor de tu pedido para la entrega.</p></div></li>
        </ol>
        <div className={styles.orderSummary}><AudioLines size={32} aria-hidden="true" /><div><strong>{product.name}</strong>{(product.variants ?? []).length > 0 && <span aria-live="polite">Variante: <b>{selectedVariantName ?? "Elige una opción en el formulario"}</b></span>}<span>1 unidad · {formatCOP(product.price_cop)} · Envío $0</span></div></div>
      </div>
      <div className={styles.form}><OrderForm product={product} landingSlug={SLUG} ctaLabel="Confirmar pedido" onVariantChange={setSelectedVariantName} /></div>
    </section>

    <section className={styles.faq} aria-labelledby="faq-title"><h2 id="faq-title">Todo claro.<br />Ahora sí, dale play.</h2><div>
      <details><summary>¿Cómo pago mi pedido?<ChevronDown aria-hidden="true" /></summary><p>Pagas cuando recibes el producto, sin anticipos. Ofrecemos pago contraentrega en toda Colombia. Por una unidad pagas {formatCOP(product.price_cop)} y el envío es gratis.</p></details>
      <details open><summary>¿En cuánto tiempo llega a mi casa?<ChevronDown aria-hidden="true" /></summary><p>El plazo estimado es de 3–4 días desde la confirmación de tu pedido. Puede variar según tu municipio y la operación de la transportadora. Te confirmaremos el plazo para tu dirección por WhatsApp.</p></details>
      <details><summary>¿Envían a mi ciudad o municipio?<ChevronDown aria-hidden="true" /></summary><p>Sí, enviamos gratis a toda Colombia con pago contraentrega. Selecciona tu departamento y municipio en el formulario e incluye tu dirección completa y las indicaciones para encontrar tu casa.</p></details>
      {battery && <details><summary>¿Cuánto dura la batería?<ChevronDown aria-hidden="true" /></summary><p>Tiene una autonomía de {battery} horas. La duración real depende del volumen, el contenido que reproduces y las condiciones de uso. Cárgalo antes de salir para aprovechar tu próximo plan.</p></details>}
      {bluetooth && <details><summary>¿Cómo lo conecto al celular?<ChevronDown aria-hidden="true" /></summary><p>Se conecta por Bluetooth {bluetooth}. Enciende el parlante, activa su modo de emparejamiento y selecciónalo en los ajustes Bluetooth de tu celular. Sigue las instrucciones de la unidad recibida para activar ese modo.</p></details>}
      {/salpicaduras/i.test(product.description) && <details><summary>¿Se puede mojar o meter a la piscina?<ChevronDown aria-hidden="true" /></summary><p>Resiste salpicaduras y polvo. No lo sumerjas ni lo uses dentro de la piscina: resistencia a salpicaduras no significa resistencia a inmersión. Evita cargarlo si está húmedo.</p></details>}
      <details><summary>¿El envío tiene un costo adicional?<ChevronDown aria-hidden="true" /></summary><p>No. El envío es totalmente gratis en toda Colombia: $0 de transporte. Por una unidad pagas únicamente {formatCOP(product.price_cop)} al recibir tu pedido.</p></details>
      <details><summary>¿Puedo corregir mi dirección?<ChevronDown aria-hidden="true" /></summary><p>Si detectas un error, avísanos al recibir el mensaje de confirmación por WhatsApp, antes de que se despache tu pedido. Incluye apartamento, torre, barrio o una referencia útil en el campo de complemento.</p></details>
      <details><summary>¿Qué hago si el producto llega con un problema?<ChevronDown aria-hidden="true" /></summary><p>Escríbenos por el canal de WhatsApp de confirmación con tu número de pedido y una descripción del problema. Conserva el empaque y, si puedes, adjunta fotos o un video para facilitar la revisión.</p></details>
    </div></section>
    <footer className={styles.footer}><span className={styles.brand}><AudioLines aria-hidden="true" /> EDROP / AUDIO</span><span>Que cada plan tenga su soundtrack.</span><a href="#inicio">Volver al inicio</a></footer>
    <div className={styles.mobileBuy} hidden={orderVisible}><div><span>Envío gratis · Pago al recibir</span><strong>{formatCOP(product.price_cop)}</strong></div><a className={styles.cta} href="#pedido">Pedir el mío</a></div>
  </main>;
}
