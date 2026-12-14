import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty" data-testid="not-found">
      <p>Página não encontrada.</p>
      <Link to="/" className="btn">Voltar ao cardápio</Link>
    </div>
  );
}
