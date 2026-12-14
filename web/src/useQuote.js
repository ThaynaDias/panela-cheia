import { useEffect, useState } from 'react';
import { api } from './api.js';

// Pede à API o cálculo de subtotal, desconto, entrega e total do carrinho.
export function useQuote(cart, coupon) {
  const [totals, setTotals] = useState(null);

  useEffect(() => {
    const items = cart.map(({ productId, quantity }) => ({ productId, quantity }));
    api('/cart/quote', { method: 'POST', body: { items, coupon } })
      .then(setTotals)
      .catch(() => setTotals(null));
  }, [cart, coupon]);

  return totals;
}

export const MIN_ORDER = 2000;
