import { formatPrice } from '../api.js';

// Resumo de valores usado no carrinho e no checkout.
export default function Summary({ totals }) {
  if (!totals) return null;
  return (
    <dl className="summary" data-testid="order-summary">
      <div><dt>Subtotal</dt><dd data-testid="summary-subtotal">{formatPrice(totals.subtotal)}</dd></div>
      {totals.discount > 0 && (
        <div className="discount"><dt>Desconto ({totals.coupon})</dt><dd data-testid="summary-discount">−{formatPrice(totals.discount)}</dd></div>
      )}
      <div>
        <dt>Entrega</dt>
        <dd data-testid="summary-delivery">{totals.deliveryFee === 0 ? 'Grátis' : formatPrice(totals.deliveryFee)}</dd>
      </div>
      <div className="total"><dt>Total</dt><dd data-testid="summary-total">{formatPrice(totals.total)}</dd></div>
    </dl>
  );
}
