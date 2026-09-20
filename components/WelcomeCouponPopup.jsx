'use client';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Copy, Check, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { API_BASE_URL } from '@/config';

// Guest popup repeat interval (2 minutes in ms)
const GUEST_REPEAT_INTERVAL = 2 * 60 * 1000;
// Key to store pending coupon for checkout
const PENDING_COUPON_KEY = 'mykidzo_pending_coupon';

const WelcomeCouponPopup = () => {
  const { user, loading } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const intervalRef = useRef(null);
  const initialTimerRef = useRef(null);

  const [popupSettings, setPopupSettings] = useState({
    enabled: true,
    imageUrl: '',
    redirectUrl: '',
    delaySeconds: 10,
    title: 'WELCOME OFFER',
    couponCode: 'MYKIDZO10',
    discountText: '10% OFF'
  });

  // Load settings from localStorage + API
  const loadSettings = async () => {
    try {
      let loadedSettings = null;
      const saved = localStorage.getItem('vaugun_offer_popup_settings');
      if (saved) {
        try { loadedSettings = JSON.parse(saved); } catch (e) {}
      }

      const res = await fetch(`${API_BASE_URL}/public/settings?t=${Date.now()}`);
      if (res.ok) {
        const resJson = await res.json();
        const data = resJson.data || resJson;
        if (data?.offer_popup_settings && typeof data.offer_popup_settings === 'object') {
          loadedSettings = { ...loadedSettings, ...data.offer_popup_settings };
          localStorage.setItem('vaugun_offer_popup_settings', JSON.stringify(loadedSettings));
        }
      }

      if (loadedSettings) {
        setPopupSettings(prev => ({ ...prev, ...loadedSettings }));
      }
    } catch (err) {
      console.warn('Failed to load offer popup settings:', err);
    }
  };

  useEffect(() => {
    loadSettings();
    const handleSync = () => loadSettings();
    window.addEventListener('vaugun_settings_updated', handleSync);
    return () => window.removeEventListener('vaugun_settings_updated', handleSync);
  }, []);

  // Schedule popup: show after delaySeconds, then repeat every 2 min for guests
  useEffect(() => {
    if (initialTimerRef.current) clearTimeout(initialTimerRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (loading) return;

    // Logged-in users do not see this popup
    if (user) {
      setIsOpen(false);
      return;
    }

    if (popupSettings.enabled === false) return;

    const delayMs = (popupSettings.delaySeconds || 10) * 1000;

    // Show after initial delay (e.g. 10s)
    initialTimerRef.current = setTimeout(() => {
      if (!user && popupSettings.enabled !== false) {
        setIsOpen(true);

        // Repeat every 2 minutes for guests
        intervalRef.current = setInterval(() => {
          setIsOpen(prev => {
            if (!prev) return true;
            return prev;
          });
        }, GUEST_REPEAT_INTERVAL);
      }
    }, delayMs);

    return () => {
      if (initialTimerRef.current) clearTimeout(initialTimerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [user, loading, popupSettings.enabled, popupSettings.delaySeconds]);

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleCopyCode = () => {
    const code = popupSettings.couponCode || 'MYKIDZO10';
    navigator.clipboard.writeText(code).catch(() => {});
    localStorage.setItem(PENDING_COUPON_KEY, code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (!isOpen || user || popupSettings.enabled === false) return null;

  const couponCode = popupSettings.couponCode || 'MYKIDZO10';
  const hasImage = !!(popupSettings.imageUrl && popupSettings.imageUrl.trim());

  return (
    <AnimatePresence>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 999999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          fontFamily: '"Plus Jakarta Sans", "Poppins", sans-serif',
          boxSizing: 'border-box'
        }}
      >
        {/* Backdrop Overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={handleClose}
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)'
          }}
        />

        {/* Compact Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 15 }}
          transition={{ type: 'spring', damping: 26, stiffness: 340 }}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '350px',
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.4)',
            overflow: 'hidden',
            zIndex: 1,
            display: 'flex',
            flexDirection: 'column',
            boxSizing: 'border-box'
          }}
        >
          {/* Top Close Button (Always visible & accessible) */}
          <button
            onClick={handleClose}
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              border: 'none',
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              borderRadius: '50%',
              width: '30px',
              height: '30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#ffffff',
              zIndex: 30,
              transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#ef4444'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.65)'; }}
            aria-label="Close popup"
          >
            <X size={15} />
          </button>

          {/* 1:1 Square Image Section */}
          {hasImage && (
            <div
              style={{
                width: '100%',
                aspectRatio: '1 / 1',
                backgroundColor: '#f8fafc',
                overflow: 'hidden',
                position: 'relative',
                cursor: popupSettings.redirectUrl ? 'pointer' : 'default'
              }}
              onClick={() => {
                if (popupSettings.redirectUrl) {
                  window.location.href = popupSettings.redirectUrl;
                }
              }}
            >
              <img
                src={popupSettings.imageUrl}
                alt={popupSettings.title || 'Welcome Offer'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  display: 'block'
                }}
                onError={e => { e.currentTarget.style.display = 'none'; }}
              />
            </div>
          )}

          {/* Compact Body Content */}
          <div
            style={{
              padding: hasImage ? '1rem 1.25rem 1.25rem' : '1.35rem 1.25rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              textAlign: 'center'
            }}
          >
            {/* Header / Discount Title */}
            <div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.62rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: '#1d4ed8',
                backgroundColor: '#eff6ff',
                padding: '0.25rem 0.65rem',
                borderRadius: '100px',
                marginBottom: '0.4rem'
              }}>
                <Sparkles size={11} color="#1d4ed8" />
                {popupSettings.title || 'WELCOME OFFER'}
              </div>

              <h2 style={{
                fontSize: '1.2rem',
                fontWeight: 900,
                margin: '0 0 0.25rem 0',
                color: '#0f172a',
                letterSpacing: '-0.3px',
                lineHeight: 1.25
              }}>
                Flat {popupSettings.discountText || '10% OFF'}
              </h2>

              <p style={{
                fontSize: '0.74rem',
                color: '#64748b',
                margin: 0,
                lineHeight: 1.4
              }}>
                Copy this code and login to apply at checkout.
              </p>
            </div>

            {/* Promo Code Box */}
            <div style={{
              backgroundColor: '#f8fafc',
              border: '1.5px dashed #cbd5e1',
              borderRadius: '12px',
              padding: '0.65rem 0.85rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem'
            }}>
              <div style={{ textAlign: 'left' }}>
                <span style={{
                  fontSize: '0.52rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  color: '#94a3b8',
                  display: 'block',
                  fontWeight: 700,
                  marginBottom: '1px'
                }}>
                  PROMO CODE
                </span>
                <span style={{
                  fontSize: '1.15rem',
                  fontWeight: 900,
                  letterSpacing: '1.5px',
                  color: '#1d4ed8',
                  fontFamily: 'monospace'
                }}>
                  {couponCode}
                </span>
              </div>

              <button
                onClick={handleCopyCode}
                style={{
                  backgroundColor: copied ? '#16a34a' : '#1d4ed8',
                  border: 'none',
                  color: '#ffffff',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  transition: 'all 0.2s',
                  whiteSpace: 'nowrap',
                  boxShadow: copied ? '0 2px 8px rgba(22, 163, 74, 0.3)' : '0 2px 8px rgba(29, 78, 216, 0.3)'
                }}
              >
                {copied ? <Check size={12} strokeWidth={3} /> : <Copy size={12} />}
                {copied ? 'COPIED!' : 'COPY'}
              </button>
            </div>

            {/* Optional Redirect Action Button */}
            {popupSettings.redirectUrl && (
              <a
                href={popupSettings.redirectUrl}
                onClick={handleClose}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  padding: '0.65rem 1rem',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  textDecoration: 'none',
                  transition: 'background-color 0.2s',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.15)'
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#1e293b'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#0f172a'; }}
              >
                <span>Shop Now</span>
                <ChevronRight size={14} />
              </a>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default WelcomeCouponPopup;
