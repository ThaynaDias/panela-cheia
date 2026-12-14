import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, formatPrice } from '../api.js';
import { useStore } from '../store.jsx';

const paymentLabels = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro' };

export default function OrderConfirmed() {
  const { id } = useParams();
  const location = useLocation();
  const { session } = useStore();
  const [order, setOrder] = useState(location.state?.order ?? null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (order || !session) return;
    api(`/orders/${id}`, { token: session.token }).then(setOrder).catch((err) => setError(err.message));
  }, [id, order, session]);

  if (error || (!order && !session)) {
    return (
      <div className="empty" data-testid="order-not-found">
        <p>{error || 'Pedido não encontrado.'}</p>
        <Link to="/" className="btn">Voltar ao cardápio</Link>
      </div>
    );
  }
  if (!order) return <p className="muted">Carregando…</p>;

  return (
    <section className="narrow confirmed" data-testid="order-confirmed">
      <span className="emoji big" aria-hidden="true">🛵</span>
      <h1>Pedido confirmado!</h1>
      <p>
        Pedido <strong data-testid="order-number">#{order.id}</strong>. Previsão de entrega em{' '}
        <strong data-testid="order-eta">{order.estimatedMinutes} minutos</strong>.
      </p>
      <dl className="summary">
        <div><dt>Pagamento</dt><dd data-testid="order-payment">{paymentLabels[order.payment]}</dd></div>
        <div><dt>Entrega em</dt><dd data-testid="order-address">{order.address.street}, {order.address.number}</dd></div>
        <div className="total"><dt>Total</dt><dd data-testid="order-total">{formatPrice(order.total)}</dd></div>
      </dl>
      <Link to="/" className="btn" data-testid="new-order">Fazer outro pedido</Link>
    </section>
  );
}
