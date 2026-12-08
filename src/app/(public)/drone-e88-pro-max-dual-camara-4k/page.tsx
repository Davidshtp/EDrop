"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Camera,
  Check,
  ChevronDown,
  MessageCircle,
  PackageCheck,
  Plane,
  Truck,
  Wallet,
  ArrowUpRight,
  Radio,
  FoldVertical,
  Focus,
  Rotate3d,
  Power,
  Quote,
} from "lucide-react";
import { OrderForm } from "@/components/landing/order-form";
import { getLandingBySlug } from "@/lib/api/landings";
import {
  DRONE_E88_PRO_MAX_OFFERS,
  DRONE_E88_PRO_MAX_SLUG,
} from "@/lib/order-pricing";
import { getSessionId, getUtmParams, trackLandingEvent } from "@/lib/tracking";
import type { LandingWithProduct } from "@/lib/types";
import { formatCOP } from "@/lib/utils";
import styles from "./page.module.css";
import { customerComments, reviewPhotos } from "./reviews";

// Editorial summaries are shown only when supported by the live product record.
const featureDefinitions = [
  { match: /(?:dual.{0,15}camara|camara.{0,25}dual)/, icon: Camera, title: "Doble cámara", text: "Más de un ángulo para explorar tus lugares favoritos." },
  { match: /fpv/, icon: Radio, title: "Vista en tu celular", text: "Conecta por Wi-Fi y mira la cámara en tiempo real." },
  { match: /plegable/, icon: FoldVertical, title: "Pliégalo. Llévalo.", text: "Brazos plegables para acompañarte en tu próxima salida." },
  { match: /giroscopio.{0,15}6 ejes/, icon: Focus, title: "Estabilidad en vuelo", text: "Giroscopio de 6 ejes para ayudarte a mantener el control." },
  { match: /despegue.{0,40}una sola tecla/, icon: Power, title: "Despega con un botón", text: "Despegue y aterrizaje de una sola tecla. Así de fácil." },
  { match: /360[°º]/, icon: Rotate3d, title: "Dale un giro de 360°", text: "Prueba un giro acrobático cuando domines los controles." },
];

export default function Page() {
  const [landing, setLanding] = useState<LandingWithProduct | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [retry, setRetry] = useState(0);
  const [selectedImage, setSelectedImage] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [orderVisible, setOrderVisible] = useState(false);
  const tracked = useRef(false);
  const orderRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    getLandingBySlug(DRONE_E88_PRO_MAX_SLUG).then((data) => {
      if (!active) return;
      setLanding(data);
      setStatus(data ? "ready" : "missing");
    }).catch(() => {
      if (active) setStatus("error");
    });
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (!landing || tracked.current) return;
    tracked.current = true;
    trackLandingEvent({
      landingSlug: DRONE_E88_PRO_MAX_SLUG,
      eventType: "page_view",
      sessionId: getSessionId(),
      utm: getUtmParams(),
    });
  }, [landing]);

  useEffect(() => {
    const element = orderRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setOrderVisible(entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [landing]);

  if (status !== "ready" || !landing) {
    return (
      <main className={`${styles.page} ${styles.state}`} data-landing-page aria-busy={status === "loading"}>
        <Plane size={48} aria-hidden="true" />
        <h1>{status === "loading" ? "Preparando tu próxima aventura…" : status === "error" ? "No pudimos cargar el producto" : "Producto no disponible"}</h1>
        <p>{status === "loading" ? "Un momento, por favor." : status === "error" ? "Revisa tu conexión y vuelve a intentarlo." : "Esta landing todavía no está publicada o el producto no está disponible."}</p>
        {status === "error" && (
          <button className={styles.cta} onClick={() => { setStatus("loading"); setRetry(value => value + 1); }}>
            Reintentar
          </button>
        )}
      </main>
    );
  }

  const { product } = landing;
  const images = product.images.filter((image) => image.url);
  const currentImage = images[selectedImage] ?? images[0];
  const summaryImage = images[1] ?? images[0];
  const productText = `${product.name} ${product.description}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const features = featureDefinitions.filter(feature => feature.match.test(productText));
  const selectedOffer = DRONE_E88_PRO_MAX_OFFERS.find((offer) => offer.quantity === quantity) ?? DRONE_E88_PRO_MAX_OFFERS[0];
  const compareAtPrice = product.compare_at_price_cop && product.compare_at_price_cop > DRONE_E88_PRO_MAX_OFFERS[0].totalCop
    ? product.compare_at_price_cop : null;

  return (
    <main className={styles.page} data-landing-page>
      <div className={styles.announcement}>
        <Truck size={17} aria-hidden="true" /> ENVÍO GRATIS A TODA COLOMBIA · PAGA AL RECIBIR
      </div>
      <header className={styles.header}>
        <a href="#inicio" className={styles.brand} aria-label="EDrop, inicio">
          <Plane aria-hidden="true" /> edrop<span> / fuera de lo común</span>
        </a>
        <nav aria-label="Navegación del producto">
          <a href="#detalles">Conócelo</a>
          <a href="#resenas">Reseñas</a>
          <a href="#ofertas">Ofertas</a>
          <a href="#pedido">Pedir ahora</a>
        </nav>
      </header>

      <section id="inicio" className={styles.hero}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}><span className={styles.liveDot} /> TU PRIMER DRONE. TU PRÓXIMO PLAN.</p>
          <h1>Despega.<br /><span>Paga al recibir.</span></h1>
          <p className={styles.productName}>{product.name}</p>
          <p className={styles.lead}>
            El mismo parche. Una vista completamente diferente. Haz de tu próxima salida algo que quieras volver a ver.
          </p>
          <div className={styles.heroBadges}>{features.slice(0, 3).map(({ icon: Icon, title }) => <span key={title}><Icon size={15} aria-hidden="true" />{title}</span>)}</div>
          <div className={styles.heroPrice}><span>1 DRONE · PRECIO TOTAL</span>{compareAtPrice && <span className={styles.comparePrice}>Antes <s>{formatCOP(compareAtPrice)}</s></span>}<strong>{formatCOP(DRONE_E88_PRO_MAX_OFFERS[0].totalCop)} <small>COP</small></strong><p>Envío $0 · Sin pago anticipado</p></div>
          <a href="#ofertas" className={styles.cta}>Elegir mi oferta <ArrowUpRight size={19} aria-hidden="true" /></a>
          <div className={styles.deliveryBenefits}><span><Truck size={20} aria-hidden="true" /><b>Envío gratis</b><small>A toda Colombia</small></span><span><Wallet size={20} aria-hidden="true" /><b>Contraentrega</b><small>Pagas cuando llegue</small></span></div>
        </div>
        <div className={styles.gallery}>
          <div className={styles.galleryTop}><span>CONOCE TU PRÓXIMO DRONE</span><span className={styles.photoCounter}>{String(images.indexOf(currentImage) + 1 || 1).padStart(2, "0")} / {String(images.length || 1).padStart(2, "0")}</span></div>
          <div className={styles.photo}>
            {currentImage
              ? <img src={currentImage.url} alt={currentImage.alt || product.name} fetchPriority="high" />
              : <div className={styles.noImage}><Plane size={72} /><span>{product.name}</span></div>}
          </div>
          <div className={styles.galleryBottom}>
            <span>Todos los ángulos.<br /><b>Un solo gran plan.</b></span>
            <div className={styles.thumbnails} aria-label="Fotos del producto">
              {images.map((image, index) => (
                <button
                  key={`${image.url}-${index}`}
                  aria-label={`Ver foto ${index + 1} de ${product.name}`}
                  aria-pressed={currentImage === image}
                  onClick={() => setSelectedImage(index)}
                >
                  <img src={image.url} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className={styles.band} aria-label="Compra fácil y segura">
        <span><BadgeCheck aria-hidden="true" /> Confirmación por WhatsApp</span>
        <span><Truck aria-hidden="true" /> Envío gratis a toda Colombia</span>
        <span><Wallet aria-hidden="true" /> Pago contraentrega</span>
      </div>

      <section id="ofertas" className={styles.offers} aria-labelledby="offers-title">
        <p className={styles.eyebrow}>ELIGE CUÁNTO QUIERES AHORRAR</p>
        <h2 id="offers-title">Tu drone. Tu oferta.<br /><span>El envío va por nuestra cuenta.</span></h2>
        <p className={styles.sectionIntro}>Todos los paquetes incluyen envío gratis a toda Colombia y pago contraentrega. Este es el total que pagas al recibir.</p>
        <fieldset className={styles.offerGrid}>
          <legend className={styles.srOnly}>Elige cuántos drones quieres pedir</legend>
          {DRONE_E88_PRO_MAX_OFFERS.map((offer) => {
            const offerSavings = offer.quantity * DRONE_E88_PRO_MAX_OFFERS[0].totalCop - offer.totalCop;
            return (
              <label
                key={offer.quantity}
                className={`${styles.offerCard} ${quantity === offer.quantity ? styles.offerSelected : ""}`}
              >
                <input
                  type="radio"
                  name="drone-quantity"
                  value={offer.quantity}
                  checked={quantity === offer.quantity}
                  onChange={() => setQuantity(offer.quantity)}
                />
                <span className={styles.offerContent}>
                  <span className={styles.offerTag}>{offer.quantity === 3 ? "MAYOR AHORRO" : `PAQUETE X${offer.quantity}`}</span>
                  <span className={styles.offerQuantity}>{offer.quantity} {offer.quantity === 1 ? "unidad" : "unidades"}</span>
                  <span className={styles.offerPrice}>{offer.quantity === 1 && compareAtPrice && <span className={styles.comparePrice}>Antes <s>{formatCOP(compareAtPrice)}</s></span>}{formatCOP(offer.totalCop)}</span>
                  <span className={styles.offerDelivery}><Truck size={14} aria-hidden="true" /> Envío gratis · Contraentrega</span>
                  {offerSavings > 0
                    ? <span className={styles.offerSavings}>Ahorras {formatCOP(offerSavings)}</span>
                    : <span className={styles.offerSavings}>Envío gratis</span>}
                </span>
                <span className={styles.radioMark} aria-hidden="true"><Check size={14} /></span>
              </label>
            );
          })}
        </fieldset>
        <div className={styles.offerFooter}>
          <p>Seleccionado: <strong>{quantity} {quantity === 1 ? "drone" : "drones"} · {formatCOP(selectedOffer.totalCop)}</strong></p>
          <a className={styles.cta} href="#pedido">Continuar con mi pedido</a>
        </div>
      </section>

      {features.length > 0 && <section id="detalles" className={styles.details} aria-labelledby="features-title">
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>01 / PEQUEÑO DRONE. GRANDES PLANES.</p><h2 id="features-title">Mucho por descubrir.<br /><span>Fácil de disfrutar.</span></h2></div>
          <p className={styles.lead}>Lo que hace especial a tu drone, sin darle tantas vueltas.</p>
        </div>
        <div className={styles.featureGrid}>
          {features.map(({ icon: Icon, title, text }, index) => <article className={styles.featureCard} key={title}>
            <div className={styles.featureTop}><Icon size={25} aria-hidden="true" /><span>0{index + 1}</span></div>
            <h3>{title}</h3><p>{text}</p>
          </article>)}
        </div>
        {images[1] && <div className={styles.detailShowcase}>
          <div className={styles.detailPhoto}><img src={images[1].url} alt={images[1].alt || `Detalle de ${product.name}`} loading="lazy" /></div>
          <div><p className={styles.eyebrow}>HAZ ESPACIO PARA OTRO PLAN</p><h2>Sal de la rutina.<br /><span>Cambia el ángulo.</span></h2><p className={styles.lead}>Un paseo, una tarde al aire libre y algo nuevo por descubrir. ¿Dónde vas a hacerlo despegar?</p><a className={styles.textLink} href="#ofertas">Encuentra tu paquete <ArrowUpRight size={20} aria-hidden="true" /></a></div>
        </div>}
      </section>}

      {(product.videos ?? []).length > 0 && (
        <section className={styles.videos} aria-labelledby="videos-title">
          <div><p className={styles.eyebrow}>MÍRALO EN ACCIÓN</p><h2 id="videos-title">Así se ve de cerca.</h2></div>
          <div className={styles.videoGrid}>
            {product.videos!.map((video) => (
              <video key={video.url} src={video.url} aria-label={video.alt || product.name} controls preload="none" playsInline />
            ))}
          </div>
        </section>
      )}

      <section id="resenas" className={styles.reviews} aria-labelledby="reviews-title">
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>LA EXPERIENCIA DE OTROS COMPRADORES</p><h2 id="reviews-title">Ya lo probaron.<br /><span>Esto es lo que cuentan.</span></h2></div>
          <p className={styles.lead}>Así cuentan su experiencia quienes ya lo probaron.</p>
        </div>
        <div className={styles.reviewGallery} aria-label="Galería de fotos del producto">
          {reviewPhotos.map((photo) => <a key={photo.photo} className={styles.reviewPhoto} href={`/images/drone/reviews/foto-${photo.photo}.webp`} target="_blank" rel="noopener noreferrer" aria-label={`Ampliar foto: ${photo.alt} (abre otra pestaña)`}>
            <img src={`/images/drone/reviews/foto-${photo.photo}.webp`} alt={photo.alt} width={900} height={1200} loading="lazy" />
            <span className={styles.reviewPhotoLabel}>Ver foto completa ↗</span>
          </a>)}
        </div>
        <div className={styles.reviewGrid}>
          {customerComments.map((comment, index) => <article className={styles.reviewCard} key={comment} aria-label={`Opinión del producto ${index + 1}`}>
            <div className={styles.reviewBody}>
              <Quote className={styles.reviewQuote} size={23} aria-hidden="true" />
              <span className={styles.reviewNumber}>OPINIÓN {String(index + 1).padStart(2, "0")}</span>
              <blockquote className={styles.reviewComment}>{comment}</blockquote>
            </div>
          </article>)}
        </div>
      </section>

      <section className={styles.howToOrder} aria-labelledby="how-title">
        <div>
          <p className={styles.eyebrow}>SENCILLO, DE PRINCIPIO A FIN</p>
          <h2 id="how-title">Pídelo hoy.<br /><span>Paga al recibir.</span></h2>
        </div>
        <ol className={styles.steps}>
          <li><MessageCircle aria-hidden="true" /><div><strong>Completa tus datos</strong><p>Déjanos el celular donde recibes WhatsApp.</p></div></li>
          <li><PackageCheck aria-hidden="true" /><div><strong>Confirmamos contigo</strong><p>Verificamos el paquete y la dirección de entrega.</p></div></li>
          <li><Truck aria-hidden="true" /><div><strong>Recíbelo en tu casa</strong><p>Envío gratis. Coordinamos los detalles por WhatsApp.</p></div></li>
          <li><Wallet aria-hidden="true" /><div><strong>Paga cuando llegue</strong><p>El valor a pagar es el total de tu paquete seleccionado.</p></div></li>
        </ol>
      </section>

      <section id="pedido" ref={orderRef} className={styles.order}>
        <div className={styles.orderCopy}>
          <p className={styles.eyebrow}>TU PRÓXIMA AVENTURA TE ESPERA</p>
          <h2>Elige tu paquete.<br /><span>Hazlo despegar.</span></h2>
          <p>Déjanos tus datos de entrega. Te escribimos por WhatsApp para confirmar tu pedido y pagas cuando lo recibes.</p>
          <div className={styles.orderSummary}>
            {summaryImage && <img className={styles.orderProductPhoto} src={summaryImage.url} alt={summaryImage.alt || product.name} width={120} height={120} loading="lazy" />}
            <div>
              <strong>{product.name}</strong>
              <span>{quantity} {quantity === 1 ? "unidad" : "unidades"} · Total contraentrega</span>
              {quantity === 1 && compareAtPrice && <span className={styles.comparePrice}>Antes <s>{formatCOP(compareAtPrice)}</s></span>}
              <strong className={styles.summaryPrice}>{formatCOP(selectedOffer.totalCop)}</strong>
              <span>Envío gratis a toda Colombia</span>
              <a href="#ofertas">Cambiar paquete</a>
            </div>
          </div>
        </div>
        <div className={styles.form}>
          <OrderForm
            product={product}
            landingSlug={DRONE_E88_PRO_MAX_SLUG}
            quantity={quantity}
            totalCop={selectedOffer.totalCop}
            ctaLabel="Confirmar pedido"
          />
        </div>
      </section>

      <section className={styles.faq} aria-labelledby="faq-title">
        <div><p className={styles.eyebrow}>DEL PEDIDO AL PRIMER VUELO</p><h2 id="faq-title">Resuelve tus dudas.<br /><span>Y prepárate para volar.</span></h2><p className={styles.sectionIntro}>Compra, preparación y primeros pasos con tu drone.</p></div>
        <div>
          <details open><summary>¿Cómo preparo el drone para el primer vuelo?<ChevronDown aria-hidden="true" /></summary><p>Carga completamente la batería con el cable USB, instala las pilas del control según el manual y despliega los brazos. Colócalo sobre una superficie plana, enciende el drone y el control, y sigue los pasos de emparejamiento y calibración del manual incluido antes de despegar.</p></details>
          <details><summary>¿Es adecuado si nunca he volado un drone?<ChevronDown aria-hidden="true" /></summary><p>Está pensado para iniciarse. Empieza con movimientos suaves y vuelos bajos en un espacio despejado, lejos de personas y obstáculos. Practica primero el despegue, mantener la posición y aterrizar; deja los giros acrobáticos para cuando domines los controles.</p></details>
          {features.some(feature => feature.icon === Radio) && <details><summary>¿Cómo veo la cámara en mi celular?<ChevronDown aria-hidden="true" /></summary><p>Enciende el drone, conecta tu celular a la red Wi-Fi que emite y abre la aplicación indicada en su manual o código QR. Desde esa aplicación puedes ver la imagen en tiempo real. Usa la app correspondiente a tu unidad para configurar la conexión.</p></details>}
          <details><summary>¿Qué hago si se desvía al despegar?<ChevronDown aria-hidden="true" /></summary><p>Aterriza y revisa que las hélices y los protectores estén bien instalados. Vuelve a calibrarlo sobre una superficie plana siguiendo el manual y prueba sin viento. Si sigue desviándose, revisa las instrucciones de ajuste antes de continuar.</p></details>
          <details><summary>¿Cómo lo guardo después de usarlo?<ChevronDown aria-hidden="true" /></summary><p>Apaga el drone y el control, deja que la batería se enfríe antes de cargarla y pliega los brazos sin forzarlos. Guárdalo seco, protegido del calor y con sus accesorios organizados. Sigue las indicaciones de carga y almacenamiento del manual.</p></details>
          <details><summary>¿El envío es gratis en Colombia?<ChevronDown aria-hidden="true" /></summary><p>Sí, los paquetes incluyen envío gratis a toda Colombia y pago contraentrega. Al confirmar por WhatsApp verificamos tu dirección, la cobertura de la transportadora y los detalles de entrega.</p></details>
          <details open><summary>¿Cuánto cuesta cada paquete?<ChevronDown aria-hidden="true" /></summary><p>Una unidad cuesta {formatCOP(DRONE_E88_PRO_MAX_OFFERS[0].totalCop)}, dos cuestan {formatCOP(DRONE_E88_PRO_MAX_OFFERS[1].totalCop)} y tres cuestan {formatCOP(DRONE_E88_PRO_MAX_OFFERS[2].totalCop)}. El envío es gratis y pagas contraentrega.</p></details>
          <details><summary>¿Cómo pago?<ChevronDown aria-hidden="true" /></summary><p>No necesitas pagar por adelantado. Confirmamos tu pedido por WhatsApp y pagas el total de tu paquete cuando lo recibes.</p></details>
          <details><summary>¿Puedo pedir más de un drone?<ChevronDown aria-hidden="true" /></summary><p>Sí. Elige un paquete de una, dos o tres unidades. Verás el total antes de confirmar y puedes cambiar de paquete cuando quieras.</p></details>
          <details><summary>¿Cómo confirmo la dirección y entrega?<ChevronDown aria-hidden="true" /></summary><p>Completa departamento, municipio y dirección en el formulario. Luego te contactamos por WhatsApp para confirmar los detalles.</p></details>
        </div>
      </section>

      <footer className={styles.footer}>
        <span className={styles.brand}><Plane aria-hidden="true" /> edrop / fuera de lo común</span>
        <span>Tu próxima aventura empieza desde arriba.</span>
        <a href="#inicio">Volver al inicio</a>
      </footer>

      <div className={styles.mobileBuy} hidden={orderVisible}>
        <div><span>{quantity} {quantity === 1 ? "unidad" : "unidades"} · Envío gratis</span><strong>{formatCOP(selectedOffer.totalCop)}</strong></div>
        <a className={styles.cta} href="#ofertas">Elegir paquete</a>
      </div>
    </main>
  );
}


