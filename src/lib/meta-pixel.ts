type PixelCommand = unknown[];
interface PixelQueue {
  (...args: PixelCommand): void;
  callMethod?: (...args: PixelCommand) => void;
  queue: PixelCommand[];
  push: PixelQueue;
  loaded: boolean;
  version: string;
}

declare global {
  interface Window {
    fbq?: PixelQueue;
    _fbq?: PixelQueue;
  }
}

const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
let initialized = false;
let lastPage: string | undefined;
const sentOrders = new Set<string>();

function getPixel(): PixelQueue | undefined {
  if (typeof window === "undefined" || !pixelId || !/^\d+$/.test(pixelId)) return;
  if (!window.fbq) {
    const fbq: PixelQueue = Object.assign(function (...args: PixelCommand) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    }, { queue: [] as PixelCommand[], loaded: true, version: "2.0" }) as PixelQueue;
    fbq.push = fbq;
    window.fbq = fbq;
    window._fbq ??= fbq;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
  if (!initialized) {
    // Only explicit events; never pass customer form values to advanced matching.
    window.fbq("set", "autoConfig", false, pixelId);
    window.fbq("init", pixelId);
    initialized = true;
  }
  return window.fbq;
}

export function trackMetaPageView(path: string): void {
  try {
    const fbq = getPixel();
    if (!fbq || lastPage === path) return;
    fbq("trackSingle", pixelId, "PageView");
    lastPage = path;
  } catch {
    // Advertising failures must never interrupt the storefront.
  }
}

export function trackMetaPurchase(order: {
  orderNumber: string;
  totalCop: number;
  quantity: number;
  productId: string;
}): void {
  try {
    if (!Number.isFinite(order.totalCop) || order.totalCop < 0 || sentOrders.has(order.orderNumber)) return;
    const fbq = getPixel();
    if (!fbq) return;
    fbq("trackSingle", pixelId, "Purchase", {
      currency: "COP",
      value: order.totalCop,
      content_type: "product",
      content_ids: [order.productId],
      contents: [{ id: order.productId, quantity: order.quantity }],
      num_items: order.quantity,
    }, { eventID: `order_${order.orderNumber}` });
    sentOrders.add(order.orderNumber);
  } catch {
    // A saved order remains successful even if Meta is blocked or unavailable.
  }
}
