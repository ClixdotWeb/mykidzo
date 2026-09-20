import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Sparkles } from 'lucide-react';

const GenderSelectionModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const handleSelection = (gender) => {
    localStorage.setItem('vaugun_store_gender', gender);
    window.dispatchEvent(new Event('vaugun_store_gender_changed'));
    onClose();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 9999999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(12px)',
          padding: '1.5rem',
          fontFamily: '"Poppins", sans-serif'
        }}
      >
        <motion.div
          initial={{ scale: 0.9, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, y: 20, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          style={{
            width: '100%',
            maxWidth: '440px',
            backgroundColor: '#0c0c0c',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '28px',
            padding: '2.5rem 2rem',
            textAlign: 'center',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Subtle Background Decoration */}
          <div style={{
            position: 'absolute',
            top: '-20%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '100%',
            height: '100%',
            background: 'radial-gradient(circle at center, rgba(166, 124, 82, 0.1) 0%, transparent 70%)',
            pointerEvents: 'none'
          }} />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'rgba(166, 124, 82, 0.1)',
                border: '1px solid rgba(166, 124, 82, 0.2)',
                borderRadius: '100px',
                padding: '0.4rem 1rem',
                color: '#a67c52',
                fontSize: '0.65rem',
                fontWeight: 800,
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
                marginBottom: '1.5rem'
              }}
            >
              <Sparkles size={10} /> Mykidzo EXPERIENCE
            </motion.div>
            <h2 style={{
              fontSize: '1.75rem',
              fontWeight: 800,
              color: '#ffffff',
              marginBottom: '0.75rem',
              letterSpacing: '-0.5px'
            }}>
              Define Your Style
            </h2>
            
            <p style={{
              fontSize: '0.95rem',
              color: 'rgba(255, 255, 255, 0.5)',
              marginBottom: '2.5rem',
              lineHeight: 1.5,
              fontWeight: 400
            }}>
              Select your preferred collection to begin a premium product shopping experience.
            </p>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: '#ffffff', color: '#000000' }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelection('men')}
                style={{
                  width: '100%',
                  padding: '1.1rem',
                  borderRadius: '16px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem'
                }}
              >
                <User size={18} strokeWidth={2.5} />
                Men's Collection
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: '#ffffff', color: '#000000' }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelection('women')}
                style={{
                  width: '100%',
                  padding: '1.1rem',
                  borderRadius: '16px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem'
                }}
              >
                <User size={18} strokeWidth={2.5} />
                Women's Collection
              </motion.button>
            </div>
            
            <p style={{
              fontSize: '0.75rem',
              color: 'rgba(255, 255, 255, 0.3)',
              marginTop: '2rem',
              fontWeight: 500
            }}>
              You can change this preference anytime in settings.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GenderSelectionModal;
