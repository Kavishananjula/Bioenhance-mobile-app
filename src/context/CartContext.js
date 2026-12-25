// src/context/CartContext.js

import React, { createContext, useState, useCallback } from 'react';
import Toast from 'react-native-toast-message';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [discount, setDiscount] = useState(0);

  const addToCart = useCallback((product, quantity = 1) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.product_package_id === product.product_package_id
      );

      if (existingIndex >= 0) {
        // Update quantity
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        updated[existingIndex].total_price =
          updated[existingIndex].quantity * updated[existingIndex].unit_price;

        Toast.show({
          type: 'success',
          text1: 'Updated',
          text2: `${product.package_name} qty: ${updated[existingIndex].quantity}`,
          position: 'bottom',
          visibilityTime: 1500,
        });

        return updated;
      }

      // Add new item
      const newItem = {
        id: Date.now().toString(),
        product_package_id: product.product_package_id || product.id,
        package_name: product.package_name || product.name,
        weight_grams: product.weight_grams,
        unit_price: parseFloat(product.selling_price || product.price),
        quantity: quantity,
        total_price: parseFloat(product.selling_price || product.price) * quantity,
        qr_code_id: product.qr_code_id || null,
        scanned_via_qr: product.scanned_via_qr || false,
      };

      Toast.show({
        type: 'success',
        text1: 'Added to Cart',
        text2: `${newItem.package_name} x${quantity}`,
        position: 'bottom',
        visibilityTime: 1500,
      });

      return [...prev, newItem];
    });
  }, []);

  const removeFromCart = useCallback((itemId) => {
    setCartItems((prev) => prev.filter((item) => item.id !== itemId));
    Toast.show({
      type: 'info',
      text1: 'Removed',
      text2: 'Item removed from cart',
      position: 'bottom',
      visibilityTime: 1500,
    });
  }, []);

  const updateQuantity = useCallback((itemId, newQuantity) => {
    if (newQuantity < 1) return;
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, quantity: newQuantity, total_price: item.unit_price * newQuantity }
          : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setCustomer(null);
    setDiscount(0);
  }, []);

  const getSubtotal = useCallback(() => {
    return cartItems.reduce((sum, item) => sum + item.total_price, 0);
  }, [cartItems]);

  const getTotal = useCallback(() => {
    return getSubtotal() - discount;
  }, [cartItems, discount, getSubtotal]);

  const getTotalItems = useCallback(() => {
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [cartItems]);

  const getTotalGrams = useCallback(() => {
    return cartItems.reduce(
      (sum, item) => sum + item.weight_grams * item.quantity,
      0
    );
  }, [cartItems]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        customer,
        discount,
        setCustomer,
        setDiscount,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getSubtotal,
        getTotal,
        getTotalItems,
        getTotalGrams,
      }}>
      {children}
    </CartContext.Provider>
  );
};