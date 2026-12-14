import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useStore } from './store.jsx';
import Menu from './pages/Menu.jsx';
import ProductPage from './pages/ProductPage.jsx';
import Cart from './pages/Cart.jsx';
import Login from './pages/Login.jsx';
import Checkout from './pages/Checkout.jsx';
import OrderConfirmed from './pages/OrderConfirmed.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  const { itemCount, session, logout, toast } = useStore();
  const navigate = useNavigate();

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="logo" data-testid="logo">
            <span aria-hidden="true">🍲</span> Panela Cheia
          </Link>
          <nav className="topnav">
            <NavLink to="/" end data-testid="nav-menu">Cardápio</NavLink>
            {session ? (
              <>
                <span className="greeting" data-testid="user-greeting">Olá, {session.user.name.split(' ')[0]}</span>
                <button
                  type="button"
                  className="link-button"
                  data-testid="logout-button"
                  onClick={() => { logout(); navigate('/'); }}
                >
                  Sair
                </button>
              </>
            ) : (
              <NavLink to="/login" data-testid="nav-login">Entrar</NavLink>
            )}
            <NavLink to="/carrinho" className="cart-link" data-testid="nav-cart">
              Carrinho
              <span className="badge" data-testid="cart-count" aria-label={`${itemCount} itens no carrinho`}>
                {itemCount}
              </span>
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="container page">
        <Routes>
          <Route path="/" element={<Menu />} />
          <Route path="/prato/:id" element={<ProductPage />} />
          <Route path="/carrinho" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pedido/:id" element={<OrderConfirmed />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      {toast && (
        <div className="toast" role="status" data-testid="toast">
          {toast}
        </div>
      )}
    </>
  );
}
