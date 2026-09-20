import React, { useEffect, useState } from 'react';
import { X, Minus, Plus, ShoppingCart, ArrowRight } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from '@/hooks/useRouterShim';
import { API_BASE_URL } from '@/config';
import { getOptimizedImageUrl } from '@/lib/image-optimizer';

const CartDrawer = () => {
  const { isCartOpen, setIsCartOpen, cartItems, removeFromCart, updateQuantity, getCartTotal } = useCart();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(false);

  // Prevent body scroll when cart is open
  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isCartOpen]);

  // Screen size detection
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsMobile(window.innerWidth <= 768);
      const handleResize = () => setIsMobile(window.innerWidth <= 768);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          {/* Overlay */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="cart-overlay" 
            onClick={() => setIsCartOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.45)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              zIndex: 1000000
            }}
          />

          {/* Floating Glassmorphic Cart Drawer */}
          <motion.div 
            initial={{ x: '110%', opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '110%', opacity: 0.9 }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            className="cart-drawer"
            style={{
              position: 'fixed',
              top: isMobile ? '0.75rem' : '1rem',
              right: isMobile ? '0.75rem' : '1rem',
              bottom: isMobile ? '0.75rem' : '1rem',
              height: isMobile ? 'calc(100vh - 1.5rem)' : 'calc(100vh - 2rem)',
              width: isMobile ? 'calc(100vw - 1.5rem)' : '460px',
              maxWidth: '100%',
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(25px)',
              WebkitBackdropFilter: 'blur(25px)',
              borderRadius: '28px',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.2)',
              zIndex: 1000001,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              fontFamily: '"Poppins", sans-serif',
              boxSizing: 'border-box'
            }}
          >
            {/* Header */}
            <div className="cart-header" style={{ 
              padding: '1.75rem 2rem', 
              borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h2 className="cart-title" style={{ 
                fontSize: '1.35rem', 
                fontWeight: 800, 
                letterSpacing: '-0.02em', 
                color: 'var(--color-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                margin: 0
              }}>
                <ShoppingCart size={22} strokeWidth={2.5} color="var(--color-accent)" />
                Order Cart
                {cartItems.length > 0 && (
                  <span style={{
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    backgroundColor: 'var(--color-accent)',
                    color: '#ffffff',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '100px',
                    marginLeft: '0.25rem',
                    lineHeight: 1
                  }}>
                    {cartItems.reduce((acc, curr) => acc + curr.quantity, 0)}
                  </span>
                )}
              </h2>
              <motion.button 
                whileHover={{ scale: 1.08, backgroundColor: 'rgba(0,0,0,0.06)' }}
                whileTap={{ scale: 0.92 }}
                className="btn-icon" 
                onClick={() => setIsCartOpen(false)}
                aria-label="Close cart"
                style={{ 
                  width: '36px', 
                  height: '36px', 
                  minWidth: '36px',
                  minHeight: '36px',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  borderRadius: '50%',
                  border: '1px solid rgba(0, 0, 0, 0.08)',
                  backgroundColor: 'rgba(0, 0, 0, 0.02)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  outline: 'none',
                  color: 'var(--color-primary)',
                  padding: 0
                }}
              >
                <X size={18} strokeWidth={2.5} />
              </motion.button>
            </div>

            {/* Scrollable Items Panel */}
            <div className="cart-items" style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              {cartItems.length === 0 ? (
                <div className="empty-cart" style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  padding: '2rem',
                  textAlign: 'center',
                  color: '#6b7280'
                }}>
                  <div style={{
                    width: '90px',
                    height: '90px',
                    borderRadius: '50%',
                    backgroundColor: '#f3f4f6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#9ca3af',
                    marginBottom: '1.5rem'
                  }}>
                    <ShoppingCart size={38} strokeWidth={1.5} />
                  </div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#111827', margin: '0 0 0.5rem 0' }}>Your cart is empty</h3>
                  <p style={{ fontSize: '0.85rem', color: '#6b7280', margin: '0 0 1.75rem 0', maxWidth: '280px', lineHeight: '1.5' }}>
                    Looks like you haven't added anything to your cart yet.
                  </p>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => setIsCartOpen(false)}
                    style={{
                      padding: '0.85rem 2rem',
                      borderRadius: '100px',
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      boxShadow: '0 10px 20px rgba(0,0,0,0.05)',
                      cursor: 'pointer'
                    }}
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                cartItems.map(item => {
                  const itemKey = item.cartId || item.id || item._id;
                  return (
                    <motion.div 
                      key={itemKey} 
                      className="cart-item"
                      whileHover={{ y: -2, boxShadow: '0 8px 24px rgba(0, 0, 0, 0.04)', borderColor: 'rgba(0, 0, 0, 0.08)', backgroundColor: '#ffffff' }}
                      style={{
                        display: 'flex',
                        gap: '1rem',
                        padding: '1rem',
                        borderRadius: '20px',
                        backgroundColor: 'rgba(0, 0, 0, 0.02)',
                        border: '1px solid rgba(0, 0, 0, 0.04)',
                        transition: 'all 0.3s ease',
                        boxSizing: 'border-box'
                      }}
                    >
                      <img 
                        src={getOptimizedImageUrl(item.image || '/logo.png', 150)} 
                        alt={item.name} 
                        className="cart-item-image" 
                        style={{
                          width: '74px',
                          height: '74px',
                          borderRadius: '14px',
                          objectFit: 'cover',
                          backgroundColor: '#f1f5f9',
                          border: '1px solid rgba(0, 0, 0, 0.05)',
                          flexShrink: 0
                        }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = '/logo.png';
                        }}
                      />
                      <div className="cart-item-details" style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', flex: 1 }}>
                        <div className="cart-item-name" style={{ fontSize: '0.825rem', fontWeight: 700, color: '#111827', lineHeight: '1.3' }}>
                          {item.name.split(' (')[0]}
                        </div>

                        {(item.selectedColor || item.selectedTexture || item.selectedVariant) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.15rem', flexWrap: 'wrap' }}>
                            {item.selectedColor && (
                              <div
                                title={`Color: ${item.selectedColor.name}`}
                                style={{
                                  width: '12px',
                                  height: '12px',
                                  borderRadius: '50%',
                                  backgroundColor: item.selectedColor.code || '#cccccc',
                                  border: '1px solid rgba(0, 0, 0, 0.15)',
                                  flexShrink: 0
                                }}
                              />
                            )}

                            {item.selectedTexture && (
                              <div
                                title={`Texture: ${item.selectedTexture.name}`}
                                style={{
                                  width: '12px',
                                  height: '12px',
                                  borderRadius: '50%',
                                  backgroundImage: `url(${item.selectedTexture.image})`,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                                  border: '1px solid rgba(0, 0, 0, 0.15)',
                                  flexShrink: 0
                                }}
                              />
                            )}

                            {item.selectedVariant && (
                              <span style={{
                                fontSize: '0.62rem',
                                fontWeight: 800,
                                color: '#4b5563',
                                backgroundColor: '#f3f4f6',
                                padding: '0.1rem 0.4rem',
                                borderRadius: '6px',
                                border: '1px solid #e5e7eb',
                                lineHeight: 1
                              }}>
                                {item.selectedVariant.name}
                              </span>
                            )}

                            {(item.selectedColor || item.selectedTexture) && (
                              <span style={{ fontSize: '0.65rem', color: '#6b7280', fontWeight: 600 }}>
                                {item.selectedColor ? item.selectedColor.name : item.selectedTexture.name}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="cart-item-price" style={{ marginTop: '0.2rem', fontSize: '0.88rem', fontWeight: 800, color: 'var(--color-primary)' }}>
                          ₹{item.price.toLocaleString('en-IN')}
                        </div>

                        <div className="cart-item-actions" style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          {/* Quantity control capsule */}
                          <div className="qty-control" style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            backgroundColor: '#f1f5f9',
                            borderRadius: '100px',
                            border: '1px solid rgba(0, 0, 0, 0.06)',
                            padding: '3px',
                            gap: '2px',
                            width: 'fit-content'
                          }}>
                            <button 
                              className="qty-btn" 
                              onClick={() => updateQuantity(itemKey, -1)}
                              aria-label="Decrease quantity"
                              style={{
                                width: '28px',
                                height: '28px',
                                minWidth: '28px',
                                minHeight: '28px',
                                borderRadius: '50%',
                                backgroundColor: '#ffffff',
                                border: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#1e293b',
                                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                                transition: 'all 0.2s ease',
                                outline: 'none',
                                padding: 0
                              }}
                            >
                              <Minus size={12} strokeWidth={2.5} />
                            </button>
                            <span className="qty-value" style={{
                              padding: '0 0.5rem',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              color: '#0f172a',
                              minWidth: '24px',
                              textAlign: 'center',
                              lineHeight: 1
                            }}>{item.quantity}</span>
                            <button 
                              className="qty-btn" 
                              onClick={() => updateQuantity(itemKey, 1)}
                              aria-label="Increase quantity"
                              style={{
                                width: '28px',
                                height: '28px',
                                minWidth: '28px',
                                minHeight: '28px',
                                borderRadius: '50%',
                                backgroundColor: '#ffffff',
                                border: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#1e293b',
                                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
                                transition: 'all 0.2s ease',
                                outline: 'none',
                                padding: 0
                              }}
                            >
                              <Plus size={12} strokeWidth={2.5} />
                            </button>
                          </div>

                          {/* Remove button */}
                          <button 
                            className="remove-btn" 
                            onClick={() => removeFromCart(itemKey)}
                            style={{
                              color: '#9ca3af',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                              outline: 'none',
                              padding: '0.25rem 0.6rem',
                              borderRadius: '8px'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#ef4444';
                              e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#9ca3af';
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 && (
              <div className="cart-footer" style={{
                padding: '2rem',
                borderTop: '1px solid rgba(0, 0, 0, 0.06)',
                backgroundColor: 'rgba(250, 248, 245, 0.4)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem'
              }}>
                <div className="cart-total-row final" style={{ 
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  margin: 0,
                  padding: 0,
                  borderTop: 'none'
                }}>
                  <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#4b5563' }}>Total Amount</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#111827' }}>
                    ₹{getCartTotal().toLocaleString('en-IN')}
                  </span>
                </div>
                <motion.button 
                  className="btn btn-primary" 
                  whileHover={{ scale: 1.01, backgroundColor: '#926a45', boxShadow: '0 10px 25px rgba(166, 124, 82, 0.3)' }}
                  whileTap={{ scale: 0.99 }}
                  style={{ 
                    width: '100%', 
                    padding: '1rem', 
                    fontSize: '0.92rem',
                    backgroundColor: '#a67c52',
                    color: '#ffffff',
                    fontWeight: 800,
                    borderRadius: '100px',
                    border: 'none',
                    boxShadow: '0 8px 24px rgba(166, 124, 82, 0.2)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.3s ease',
                    outline: 'none'
                  }}
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/checkout');
                  }}
                >
                  Proceed to Checkout
                  <ArrowRight size={16} strokeWidth={2.5} />
                </motion.button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CartDrawer;
