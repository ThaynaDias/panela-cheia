import { coupons, rules } from './data.js';

export function findCoupon(code) {
  if (!code) return null;
  return coupons[String(code).trim().toUpperCase()] ?? null;
}

// Calcula os valores do pedido. Todos os valores em centavos.
export function calculateTotals(subtotal, couponCode) {
  const coupon = findCoupon(couponCode);
  const discount = coupon?.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : 0;
  const freeDelivery = subtotal >= rules.freeDeliveryFrom || coupon?.type === 'delivery';
  const deliveryFee = subtotal === 0 || freeDelivery ? 0 : rules.deliveryFee;
  return {
    subtotal,
    discount,
    deliveryFee,
    total: subtotal - discount + deliveryFee,
    coupon: coupon ? coupon.code : null,
  };
}
