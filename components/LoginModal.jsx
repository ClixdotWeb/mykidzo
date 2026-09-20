import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from '@/hooks/useRouterShim';

const defaultLogo = '/logo.png';

const LoginModal = ({ isOpen, onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loginError, setLoginError] = useState('');
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  const isValidPhone = (val) => /^[0-9]{10,15}$/.test(val.trim().replace(/[\s\-+()]/g, ''));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (isLogin) {
      if (!emailOrPhone || !password) {
        setLoginError('Please enter your email/phone and password.');
        return;
      }
      if (!isValidEmail(emailOrPhone) && !isValidPhone(emailOrPhone)) {
        setLoginError('Please enter a valid email address (e.g. name@example.com) or 10-digit mobile number.');
        return;
      }
      const res = await login(emailOrPhone, password);
      if (res && res.success) {
        if (res.user && res.user.role === 'admin') {
          navigate('/admin/dashboard');
        }
        onClose();
      } else {
        setLoginError(res?.error || 'Invalid credentials');
      }
    } else {
      if (!name || !emailOrPhone || !password) {
        setLoginError('Please fill in all fields.');
        return;
      }
      if (!isValidEmail(emailOrPhone) && !isValidPhone(emailOrPhone)) {
        setLoginError('Please enter a valid email address (e.g. name@example.com) or 10-digit mobile number.');
        return;
      }
      if (password.length < 6) {
        setLoginError('Password must be at least 6 characters.');
        return;
      }
      const res = await signup(name, emailOrPhone, password);
      if (res && res.success) {
        onClose();
      } else {
        setLoginError(res?.error || 'Signup failed');
      }
    }
  };


  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(5, 5, 5, 0.65)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '460px',
            backgroundColor: '#ffffff',
            borderRadius: '28px',
            padding: '2.5rem 2.25rem',
            boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            overflow: 'hidden',
            fontFamily: '"Poppins", sans-serif'
          }}
        >
          {/* Ambient Glow */}
          <div style={{
            position: 'absolute',
            top: '-60px',
            right: '-60px',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(166, 124, 82, 0.12) 0%, rgba(255,255,255,0) 70%)',
            pointerEvents: 'none',
            zIndex: 0
          }} />

          {/* Close Button */}
          <button
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '1.25rem',
              right: '1.25rem',
              border: 'none',
              background: 'rgba(0, 0, 0, 0.04)',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#4b5563',
              transition: 'all 0.2s ease',
              zIndex: 10
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#0a0a0a'; e.currentTarget.style.color = '#ffffff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.04)'; e.currentTarget.style.color = '#4b5563'; }}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>

          {/* Header & Logo */}
          <div style={{ textAlign: 'center', marginBottom: '1.5rem', position: 'relative', zIndex: 1 }}>
            <img src={defaultLogo} alt="Mykidzo Logo" style={{ height: '48px', width: 'auto', margin: '0 auto 0.75rem auto', display: 'block', objectFit: 'contain' }} />
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.65rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '2px',
              color: '#a67c52',
              backgroundColor: 'rgba(166, 124, 82, 0.08)',
              padding: '0.25rem 0.75rem',
              borderRadius: '100px',
              marginBottom: '0.6rem'
            }}>
              <Sparkles size={10} color="#a67c52" />
              Mykidzo Authentic Experience
            </span>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0a0a0a', letterSpacing: '-0.5px', margin: '0 0 0.35rem 0' }}>
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p style={{ color: '#6b7280', fontSize: '0.88rem', margin: 0, lineHeight: 1.4 }}>
              {isLogin ? 'Sign in to access your saved items and orders.' : 'Join Mykidzo to unlock exclusive style rewards.'}
            </p>
          </div>

          <div style={{ marginBottom: '1.5rem' }} />

          <form onSubmit={handleSubmit} style={{ position: 'relative', zIndex: 1 }}>
            <AnimatePresence initial={false}>
              {!isLogin && (
                <motion.div
                  initial={{ height: 0, opacity: 0, marginBottom: 0 }}
                  animate={{ height: 'auto', opacity: 1, marginBottom: 16 }}
                  exit={{ height: 0, opacity: 0, marginBottom: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                  style={{ overflow: 'hidden' }}
                >
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#0a0a0a', letterSpacing: '1.2px', marginBottom: '0.35rem' }}>Full Name</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <User size={16} style={{ position: 'absolute', left: '1rem', color: '#0a0a0a', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        placeholder="Your Full Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required={!isLogin}
                        style={{
                          width: '100%',
                          padding: '0.8rem 1rem 0.8rem 2.6rem',
                          borderRadius: '14px',
                          border: '1.5px solid rgba(10, 10, 10, 0.1)',
                          backgroundColor: '#fafafa',
                          fontSize: '0.92rem',
                          color: '#0a0a0a',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                          boxSizing: 'border-box'
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#0a0a0a'; e.target.style.backgroundColor = '#ffffff'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'rgba(10, 10, 10, 0.1)'; e.target.style.backgroundColor = '#fafafa'; }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div style={{ marginBottom: '1.1rem' }}>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#0a0a0a', letterSpacing: '1.2px', marginBottom: '0.35rem' }}>Email or Mobile Number</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Mail size={16} style={{ position: 'absolute', left: '1rem', color: '#0a0a0a', pointerEvents: 'none' }} />
                <input
                  type="text"
                  placeholder="Email or Mobile Number"
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.8rem 1rem 0.8rem 2.6rem',
                    borderRadius: '14px',
                    border: '1.5px solid rgba(10, 10, 10, 0.1)',
                    backgroundColor: '#fafafa',
                    fontSize: '0.92rem',
                    color: '#0a0a0a',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => { e.target.style.borderColor = '#0a0a0a'; e.target.style.backgroundColor = '#ffffff'; }}
                  onBlur={(e) => { e.target.style.borderColor = 'rgba(10, 10, 10, 0.1)'; e.target.style.backgroundColor = '#fafafa'; }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: '#0a0a0a', letterSpacing: '1.2px', marginBottom: '0.35rem' }}>Password</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock size={16} style={{ position: 'absolute', left: '1rem', color: '#0a0a0a', pointerEvents: 'none' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.8rem 2.8rem 0.8rem 2.6rem',
                    borderRadius: '14px',
                    border: '1.5px solid rgba(10, 10, 10, 0.1)',
                    backgroundColor: '#fafafa',
                    fontSize: '0.92rem',
                    color: '#0a0a0a',
                    outline: 'none',
                    transition: 'all 0.2s ease',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => { e.target.style.borderColor = '#0a0a0a'; e.target.style.backgroundColor = '#ffffff'; }}
                  onBlur={(e) => { e.target.style.borderColor = 'rgba(10, 10, 10, 0.1)'; e.target.style.backgroundColor = '#fafafa'; }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    background: 'none',
                    border: 'none',
                    color: '#9ca3af',
                    cursor: 'pointer',
                    padding: '0.25rem',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {loginError && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  color: '#ef4444',
                  backgroundColor: '#fef2f2',
                  padding: '0.75rem 1rem',
                  borderRadius: '12px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  border: '1px solid #fecaca',
                  marginBottom: '1rem',
                  textAlign: 'center'
                }}
              >
                {loginError}
              </motion.div>
            )}

            <button
              type="submit"
              style={{
                width: '100%',
                padding: '1rem',
                borderRadius: '100px',
                backgroundColor: '#0a0a0a',
                color: '#ffffff',
                fontSize: '0.88rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s cubic-bezier(0.23, 1, 0.32, 1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                marginTop: '0.5rem',
                boxShadow: '0 8px 20px rgba(10, 10, 10, 0.15)',
                position: 'relative'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#1f2937'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#0a0a0a'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              <span>{isLogin ? 'Sign In' : 'Join Mykidzo'}</span>
              <ArrowRight size={16} style={{ position: 'absolute', right: '1.5rem', top: '50%', transform: 'translateY(-50%)' }} />
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '1.75rem', fontSize: '0.88rem', color: '#6b7280', position: 'relative', zIndex: 1 }}>
            {isLogin ? "New to Mykidzo? " : "Already have an account? "}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setLoginError('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#0a0a0a',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
                marginLeft: '0.25rem'
              }}
            >
              {isLogin ? 'Create Account' : 'Sign In'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default LoginModal;
