import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Guarda carrinho, cupom e sessão no localStorage para sobreviver a recarregamentos.
const StoreContext = createContext(null);

const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const MAX_QUANTITY = 10;

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => load('pc:cart', []));
  const [coupon, setCoupon] = useState(() => load('pc:coupon', null));
  const [session, setSession] = useState(() => load('pc:session', null));
  const [toast, setToast] = useState(null);

  useEffect(() => localStorage.setItem('pc:cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('pc:coupon', JSON.stringify(coupon)), [coupon]);
  useEffect(() => localStorage.setItem('pc:session', JSON.stringify(session)), [session]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(id);
  }, [toast]);

  const value = useMemo(() => {
    const addItem = (product, quantity = 1) => {
      setCart((current) => {
        const existing = current.find((i) => i.productId === product.id);
        if (existing) {
          return current.map((i) =>
            i.productId === product.id
              ? { ...i, quantity: Math.min(i.quantity + quantity, MAX_QUANTITY) }
              : i,
          );
        }
        return [...current, {
          productId: product.id, name: product.name, price: product.price, emoji: product.emoji,
          quantity: Math.min(quantity, MAX_QUANTITY),
        }];
      });
      setToast(`${product.name} adicionado ao carrinho`);
    };

    const setQuantity = (productId, quantity) => {
      setCart((current) =>
        quantity <= 0
          ? current.filter((i) => i.productId !== productId)
          : current.map((i) =>
              i.productId === productId ? { ...i, quantity: Math.min(quantity, MAX_QUANTITY) } : i,
            ),
      );
    };

    const removeItem = (productId) => setCart((current) => current.filter((i) => i.productId !== productId));
    const clearCart = () => { setCart([]); setCoupon(null); };

    return {
      cart, coupon, session, toast,
      itemCount: cart.reduce((sum, i) => sum + i.quantity, 0),
      addItem, setQuantity, removeItem, clearCart, setCoupon,
      login: setSession,
      logout: () => setSession(null),
    };
  }, [cart, coupon, session, toast]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
