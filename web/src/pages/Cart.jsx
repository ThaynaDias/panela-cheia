import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, formatPrice } from '../api.js';
import { MAX_QUANTITY, useStore } from '../store.jsx';
import { MIN_ORDER, useQuote } from '../useQuote.js';
import Summary from '../components/Summary.jsx';

export default function Cart() {
  const { cart, coupon, setCoupon, setQuantity, removeItem, session } = useStore();
  const totals = useQuote(cart, coupon);
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState(null);

  if (cart.length === 0) {
    return (
      <div className="empty" data-testid="empty-cart">
        <p>Seu carrinho está vazio.</p>
        <Link to="/" className="btn" data-testid="go-to-menu">Ver cardápio</Link>
      </div>
    );
  }

  const applyCoupon = async (event) => {
    event.preventDefault();
    if (!couponInput.trim()) {
      setCouponMessage({ type: 'error', text: 'Digite um cupom.' });
      return;
    }
    try {
      const data = await api('/coupons/validate', { method: 'POST', body: { code: couponInput } });
      setCoupon(data.code);
      setCouponInput('');
      setCouponMessage({ type: 'success', text: `Cupom ${data.code} aplicado: ${data.description}.` });
    } catch (err) {
      setCouponMessage({ type: 'error', text: err.message });
    }
  };

  const belowMinimum = totals && totals.subtotal < MIN_ORDER;

  const goToCheckout = () => {
    if (!session) navigate('/login?redirect=/checkout');
    else navigate('/checkout');
  };

  return (
    <div className="two-cols">
      <section>
        <h1>Carrinho</h1>
        <ul className="cart-list" data-testid="cart-items">
          {cart.map((item) => (
            <li key={item.productId} className="cart-item" data-testid={`cart-item-${item.productId}`}>
              <span className="emoji" aria-hidden="true">{item.emoji}</span>
              <div className="cart-item-info">
                <strong data-testid="cart-item-name">{item.name}</strong>
                <span className="muted" data-testid="cart-item-unit-price">{formatPrice(item.price)} cada</span>
              </div>
              <div className="stepper small">
                <button
                  type="button"
                  aria-label={`Diminuir ${item.name}`}
                  data-testid={`cart-decrease-${item.productId}`}
                  onClick={() => setQuantity(item.productId, item.quantity - 1)}
                >−</button>
                <span data-testid={`cart-quantity-${item.productId}`}>{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Aumentar ${item.name}`}
                  data-testid={`cart-increase-${item.productId}`}
                  disabled={item.quantity >= MAX_QUANTITY}
                  onClick={() => setQuantity(item.productId, item.quantity + 1)}
                >+</button>
              </div>
              <strong className="line-total" data-testid={`cart-line-total-${item.productId}`}>
                {formatPrice(item.price * item.quantity)}
              </strong>
              <button
                type="button"
                className="link-button danger"
                data-testid={`cart-remove-${item.productId}`}
                onClick={() => removeItem(item.productId)}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
        <Link to="/" className="back" data-testid="continue-shopping">← Continuar comprando</Link>
      </section>

      <aside className="panel">
        <h2>Resumo</h2>

        {coupon ? (
          <p className="applied" data-testid="applied-coupon">
            Cupom <strong>{coupon}</strong>{' '}
            <button type="button" className="link-button" data-testid="remove-coupon" onClick={() => { setCoupon(null); setCouponMessage(null); }}>
              Remover
            </button>
          </p>
        ) : (
          <form className="coupon" onSubmit={applyCoupon}>
            <label htmlFor="coupon-input">Cupom de desconto</label>
            <div className="inline">
              <input
                id="coupon-input"
                data-testid="coupon-input"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Ex.: PANELA10"
              />
              <button type="submit" className="btn secondary" data-testid="apply-coupon">Aplicar</button>
            </div>
          </form>
        )}
        {couponMessage && (
          <p className={`alert ${couponMessage.type}`} role="status" data-testid="coupon-message">{couponMessage.text}</p>
        )}

        <Summary totals={totals} />

        {belowMinimum && (
          <p className="alert" data-testid="min-order-warning">
            Faltam {formatPrice(MIN_ORDER - totals.subtotal)} para o pedido mínimo de {formatPrice(MIN_ORDER)}.
          </p>
        )}

        <button type="button" className="btn full" data-testid="checkout-button" disabled={!totals || belowMinimum} onClick={goToCheckout}>
          Finalizar pedido
        </button>
      </aside>
    </div>
  );
}
