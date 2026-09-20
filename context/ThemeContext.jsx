'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

const ThemeContext = createContext({
  theme: 'mykidzo',
  setTheme: () => {},
  toggleTheme: () => {},
  isJewels: false
});

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState('mykidzo');
  const pathname = usePathname();

  const setTheme = (newTheme) => {
    const normalized = newTheme === 'jewels' ? 'jewels' : 'mykidzo';
    setThemeState(normalized);
    if (typeof window !== 'undefined') {
      localStorage.setItem('mykidzo_theme', normalized);
      document.documentElement.setAttribute('data-theme', normalized);
      document.body.setAttribute('data-theme', normalized);
      
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.setAttribute('content', normalized === 'jewels' ? '#FFC5D3' : '#0a0a0a');
      }

      window.dispatchEvent(new CustomEvent('mykidzo_theme_changed', { detail: { theme: normalized } }));
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'jewels' ? 'mykidzo' : 'jewels');
  };

  // Sync theme on initial load & URL query param change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const categoryParam = params.get('category') || '';
      const collectionParam = params.get('collection') || '';
      const isJewelsRoute = 
        categoryParam.toLowerCase().includes('jewel') || 
        collectionParam.toLowerCase().includes('jewel') || 
        pathname?.includes('/jewels');

      if (isJewelsRoute) {
        setThemeState('jewels');
        document.documentElement.setAttribute('data-theme', 'jewels');
        document.body.setAttribute('data-theme', 'jewels');
      } else {
        const savedTheme = localStorage.getItem('mykidzo_theme');
        if (savedTheme === 'jewels') {
          setThemeState('jewels');
          document.documentElement.setAttribute('data-theme', 'jewels');
          document.body.setAttribute('data-theme', 'jewels');
        } else {
          setThemeState('mykidzo');
          document.documentElement.setAttribute('data-theme', 'mykidzo');
          document.body.setAttribute('data-theme', 'mykidzo');
        }
      }
    }
  }, [pathname]);

  // Listen for custom event
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleThemeEvent = (e) => {
      if (e.detail?.theme) {
        const normalized = e.detail.theme === 'jewels' ? 'jewels' : 'mykidzo';
        setThemeState(normalized);
        document.documentElement.setAttribute('data-theme', normalized);
        document.body.setAttribute('data-theme', normalized);
      }
    };

    window.addEventListener('mykidzo_theme_changed', handleThemeEvent);
    return () => {
      window.removeEventListener('mykidzo_theme_changed', handleThemeEvent);
    };
  }, []);

  return (
    <ThemeContext.Provider value={{
      theme,
      setTheme,
      toggleTheme,
      isJewels: theme === 'jewels'
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

export default ThemeContext;
