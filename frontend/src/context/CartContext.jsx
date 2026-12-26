import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { cartAPI } from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  totalItems: 0,
  originalTotal: 0,
  subtotal: 0,
  totalDiscount: 0,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const res = await cartAPI.get();
      setCart(res.cart || EMPTY_CART);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (productId, quantity = 1) => {
    const res = await cartAPI.add(productId, quantity);
    setCart(res.cart || EMPTY_CART);
    return res;
  };

  const updateItem = async (productId, quantity) => {
    const res = await cartAPI.updateItem(productId, quantity);
    setCart(res.cart || EMPTY_CART);
    return res;
  };

  const removeItem = async (productId) => {
    const res = await cartAPI.removeItem(productId);
    setCart(res.cart || EMPTY_CART);
    return res;
  };

  const clear = async () => {
    const res = await cartAPI.clear();
    setCart(res.cart || EMPTY_CART);
    return res;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addItem,
        updateItem,
        removeItem,
        clear,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
