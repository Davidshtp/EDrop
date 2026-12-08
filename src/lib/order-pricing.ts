export const DRONE_E88_PRO_MAX_SLUG = "drone-e88-pro-max-dual-camara-4k";

export interface QuantityOffer {
  quantity: number;
  totalCop: number;
}

export const DRONE_E88_PRO_MAX_OFFERS: readonly QuantityOffer[] = [
  { quantity: 1, totalCop: 149900 },
  { quantity: 2, totalCop: 239900 },
  { quantity: 3, totalCop: 329900 },
];

export interface OrderPricing {
  unitPriceCop: number;
  totalCop: number;
}

export function getOrderPricing(
  landingSlug: string,
  catalogUnitPriceCop: number,
  quantity: number,
): OrderPricing | null {
  if (landingSlug === DRONE_E88_PRO_MAX_SLUG) {
    const offer = DRONE_E88_PRO_MAX_OFFERS.find(
      (option) => option.quantity === quantity,
    );

    return offer
      ? {
          unitPriceCop: DRONE_E88_PRO_MAX_OFFERS[0].totalCop,
          totalCop: offer.totalCop,
        }
      : null;
  }

  return {
    unitPriceCop: catalogUnitPriceCop,
    totalCop: catalogUnitPriceCop * quantity,
  };
}
