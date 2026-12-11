import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [itemCount, setItemCount] = useState(0);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const syncStateFromCart = (data) => {
    setItems(data?.items || []);
    setItemCount(data?.itemCount || 0);
    setSubtotal(data?.subtotal || 0);
  };

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setItemCount(0);
      setSubtotal(0);
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/cart');
      syncStateFromCart(res.data);
    } catch {
      // ignore initial cart load error if token invalid
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async ({ productId, packLabel, quantity = 1, customNote = '', deliveryFrequency = 'once' }) => {
    if (!isAuthenticated) {
      return { success: false, requireAuth: true, message: 'Please log in to add items to your cart.' };
    }
    try {
      const res = await api.post('/cart/items', {
        productId,
        packLabel,
        quantity,
        customNote,
        deliveryFrequency,
      });
      syncStateFromCart(res.data);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to add item to cart.' };
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    try {
      const res = await api.patch(`/cart/items/${itemId}`, { quantity });
      syncStateFromCart(res.data);
    } catch (err) {
      console.error('Update quantity failed:', err.message);
    }
  };

  const removeItem = async (itemId) => {
    try {
      const res = await api.delete(`/cart/items/${itemId}`);
      syncStateFromCart(res.data);
    } catch (err) {
      console.error('Remove cart item failed:', err.message);
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart');
      syncStateFromCart({ items: [], itemCount: 0, subtotal: 0 });
    } catch (err) {
      console.error('Clear cart failed:', err.message);
    }
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        loading,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
};
