'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from '@/hooks/useRouterShim';
import { useTheme } from '@/context/ThemeContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const SLIDE_DURATION = 5000;

/**
 * Check if an image URL is an outdated legacy dummy/fashion placeholder
 */
export const isLegacyDummyImage = (url) => {
  if (!url || typeof url !== 'string') return true;
  const u = url.toLowerCase();
  return u.includes('/assets/b1') || 
         u.includes('/assets/b2') || 
         u.includes('/assets/b3') || 
         u.includes('/assets/slide') || 
         u.includes('unsplash.com');
};

/**
 * Returns true if the given banner has at least one valid, non-dummy image URL
 */
const isValidBanner = (b) => {
  if (!b) return false;
  const hasDesktop = b.image && !isLegacyDummyImage(b.image);
  const hasMobile = b.mobileImage && !isLegacyDummyImage(b.mobileImage);
  return Boolean(hasDesktop || hasMobile);
};

export const DEFAULT_BANNERS = [
  {
    id: "banner_1",
    image: "/assets/banners/toy_frame_banner.jpg",
    mobileImage: "/assets/banners/toy_frame_banner.jpg",
    badge: "✨ SPECIAL OFFER • UP TO 40% OFF ✨",
    title: "Where Imagination Comes To Play",
    subtitle: "Certified Child-Safe & Pure Fun",
    description: "Explore certified child-safe wooden toys, STEM puzzles, and fun playsets designed to spark boundless creativity in every child.",
    link: "/products",
    buttonText: "Shop Collection Now"
  },
  {
    id: "banner_2",
    image: "/assets/banners/toy_frame_banner.jpg",
    mobileImage: "/assets/banners/toy_frame_banner.jpg",
    badge: "🚀 100% NON-TOXIC & BIS CERTIFIED 🚀",
    title: "Discover The Magic Of Learning",
    subtitle: "Parent-Approved Quality Guaranteed",
    description: "From 3D magnetic building blocks to interactive robotic kits, build brilliant young minds through purposeful joyful play.",
    link: "/products?category=STEM%20%26%20Educational%20Toys",
    buttonText: "Explore STEM Toys"
  },
  {
    id: "banner_3",
    image: "/assets/banners/toy_frame_banner.jpg",
    mobileImage: "/assets/banners/toy_frame_banner.jpg",
    badge: "🎁 FREE EXPRESS SHIPPING ON ₹499+ 🎁",
    title: "Little Smiles, Big Adventures",
    subtitle: "Everything Your Little One Loves",
    description: "Discover high-speed RC stunt vehicles, cuddly plush friends, and pretend-play doctor sets crafted for endless joy.",
    link: "/products?category=RC%20Vehicles%20%26%20Action%20Toys",
    buttonText: "Discover All Toys"
  }
];

const PremiumHero = ({ banners: initialBanners }) => {
  const { isJewels } = useTheme();
  const navigate = useNavigate();

  // Initialize immediately from prop, localStorage cache, or default banners
  const [slides, setSlides] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('vaugun_banners');
        const saved = localStorage.getItem('mykidzo_banners');
        if (saved && (saved.includes('posters__') || saved.includes('Smart Products') || saved.includes('banner_2') || saved.includes('banner_3'))) {
          localStorage.removeItem('mykidzo_banners');
        }
      } catch (e) {}
    }
    if (Array.isArray(initialBanners) && initialBanners.length > 0) {
      const valid = initialBanners.filter(isValidBanner);
      if (valid.length > 0) return valid.slice(0, 6);
    }
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('mykidzo_banners');
        if (saved) {
          const parsed = JSON.parse(saved);
          const list = Array.isArray(parsed) ? parsed : (parsed?.data || []);
          const valid = list.filter(isValidBanner);
          if (valid.length > 0) return valid.slice(0, 6);
        }
      } catch (e) {}
    }
    return DEFAULT_BANNERS;
  });

  const [current, setCurrent] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const timerRef = useRef(null);
  const touchStartX = useRef(null);

  // Sync with initialBanners prop changes immediately
  useEffect(() => {
    if (Array.isArray(initialBanners) && initialBanners.length > 0) {
      const valid = initialBanners.filter(isValidBanner);
      if (valid.length > 0) {
        setSlides(valid.slice(0, 6));
      }
    }
  }, [initialBanners]);

  // Resize check for mobile/desktop switching
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Background revalidation — fetch newest DB banners without clearing existing slides
  const loadBannerSlides = useCallback(async () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('vaugun_banners');
      }
      const res = await fetch('/api/public/banners?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data?.data || []);
        const valid = list.filter(isValidBanner);
        if (valid.length > 0) {
          setSlides(valid.slice(0, 6));
          if (typeof window !== 'undefined') {
            localStorage.setItem('mykidzo_banners', JSON.stringify(valid));
          }
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    loadBannerSlides();

    const handleSettingsUpdate = () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('vaugun_banners');
        localStorage.removeItem('mykidzo_banners');
      }
      loadBannerSlides();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('mykidzo_settings_updated', handleSettingsUpdate);
      window.addEventListener('vaugun_settings_updated', handleSettingsUpdate);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('mykidzo_settings_updated', handleSettingsUpdate);
        window.removeEventListener('vaugun_settings_updated', handleSettingsUpdate);
      }
    };
  }, [loadBannerSlides]);

  const activeSlides = (slides && slides.length > 0) ? slides : DEFAULT_BANNERS;

  // Smart Ultra-Fast Preloading
  useEffect(() => {
    if (activeSlides && activeSlides.length > 0 && typeof window !== 'undefined') {
      const firstSlide = activeSlides[0];
      const firstSrc = isMobile
        ? (firstSlide.mobileImage || firstSlide.image)
        : (firstSlide.image || firstSlide.mobileImage);
      if (firstSrc) {
        const firstImg = new Image();
        firstImg.fetchPriority = 'high';
        firstImg.src = firstSrc;
      }

      const idleTimer = setTimeout(() => {
        activeSlides.slice(1).forEach((slide) => {
          const src = isMobile
            ? (slide.mobileImage || slide.image)
            : (slide.image || slide.mobileImage);
          if (src) {
            const img = new Image();
            img.src = src;
          }
        });
      }, 1200);

      return () => clearTimeout(idleTimer);
    }
  }, [activeSlides, isMobile]);

  // Auto-rotation with manual navigation reset
  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (activeSlides.length > 1) {
      timerRef.current = setInterval(() => {
        setCurrent(prev => (prev + 1) % activeSlides.length);
      }, SLIDE_DURATION);
    }
  }, [activeSlides.length]);

  useEffect(() => {
    startTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startTimer]);

  const nextSlide = useCallback(() => {
    setCurrent(prev => (prev + 1) % activeSlides.length);
    startTimer();
  }, [activeSlides.length, startTimer]);

  const prevSlide = useCallback(() => {
    setCurrent(prev => (prev - 1 + activeSlides.length) % activeSlides.length);
    startTimer();
  }, [activeSlides.length, startTimer]);

  const handleDotClick = useCallback((idx) => {
    setCurrent(idx);
    startTimer();
  }, [startTimer]);

  // Touch Swipe handlers
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (!touchStartX.current) return;
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diffX) > 40) {
      if (diffX > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  const currentSlide = activeSlides[current] || activeSlides[0] || DEFAULT_BANNERS[0];

  const cleanMobile = (currentSlide.mobileImage && !isLegacyDummyImage(currentSlide.mobileImage)) 
    ? currentSlide.mobileImage 
    : (currentSlide.image || '/assets/banners/toy_frame_banner.jpg');
  const cleanDesktop = (currentSlide.image && !isLegacyDummyImage(currentSlide.image)) 
    ? currentSlide.image 
    : (currentSlide.mobileImage || '/assets/banners/toy_frame_banner.jpg');

  return (
    <section
      className="mykidzo-hero-section"
      style={{
        width: '100%',
        position: 'relative',
        backgroundColor: '#D64000',
        overflow: 'hidden',
        boxSizing: 'border-box'
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <style>{`
        .mykidzo-hero-aspect-container {
          width: 100%;
          position: relative;
          aspect-ratio: 16 / 7;
          min-height: 420px;
          max-height: 560px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        @media (max-width: 1024px) {
          .mykidzo-hero-aspect-container {
            aspect-ratio: 16 / 8 !important;
            min-height: 380px !important;
            max-height: 480px !important;
          }
        }
        @media (max-width: 768px) {
          .mykidzo-hero-aspect-container {
            aspect-ratio: 16 / 11 !important;
            min-height: 320px !important;
            max-height: 420px !important;
          }
        }
        @media (max-width: 480px) {
          .mykidzo-hero-aspect-container {
            aspect-ratio: 4 / 3 !important;
            min-height: 300px !important;
          }
        }

        .mykidzo-hero-center-content {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 1.5rem 3rem;
          z-index: 4;
          pointer-events: none;
          max-width: 880px;
          margin: 0 auto;
          left: 0;
          right: 0;
          box-sizing: border-box;
        }
        .mykidzo-hero-title {
          color: #ffffff;
          font-size: clamp(2rem, 3.8vw, 3.2rem);
          font-weight: 900;
          line-height: 1.15;
          margin: 0 0 0.85rem 0;
          letter-spacing: -0.02em;
          text-shadow: none;
          pointer-events: auto;
          max-width: 800px;
        }
        .mykidzo-hero-desc {
          color: #ffffff;
          font-size: clamp(0.95rem, 1.3vw, 1.15rem);
          font-weight: 500;
          line-height: 1.5;
          margin: 0;
          max-width: 660px;
          text-shadow: none;
          pointer-events: auto;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        @media (max-width: 768px) {
          .mykidzo-hero-center-content {
            padding: 3.2rem 1.25rem 3.4rem 1.25rem !important;
            max-width: 90% !important;
          }
          .mykidzo-hero-title {
            font-size: clamp(1.35rem, 5.5vw, 1.8rem) !important;
            margin-bottom: 0.4rem !important;
            font-weight: 800 !important;
            max-width: 95% !important;
            line-height: 1.2 !important;
          }
          .mykidzo-hero-desc {
            font-size: clamp(0.78rem, 3vw, 0.9rem) !important;
            line-height: 1.4 !important;
            max-width: 90% !important;
            -webkit-line-clamp: 3 !important;
          }
        }

        @media (max-width: 480px) {
          .mykidzo-hero-center-content {
            padding: 3.2rem 1rem 3.4rem 1rem !important;
          }
          .mykidzo-hero-title {
            font-size: clamp(1.2rem, 5.2vw, 1.48rem) !important;
            margin-bottom: 0.35rem !important;
            line-height: 1.18 !important;
          }
          .mykidzo-hero-desc {
            font-size: clamp(0.72rem, 2.8vw, 0.82rem) !important;
            line-height: 1.35 !important;
            max-width: 90% !important;
            -webkit-line-clamp: 2 !important;
          }
        }

        @media (max-width: 360px) {
          .mykidzo-hero-center-content {
            padding: 2.8rem 0.75rem 3rem 0.75rem !important;
          }
          .mykidzo-hero-title {
            font-size: 1.12rem !important;
            margin-bottom: 0.25rem !important;
          }
          .mykidzo-hero-desc {
            font-size: 0.68rem !important;
            line-height: 1.3 !important;
            -webkit-line-clamp: 2 !important;
          }
        }
      `}</style>
      
      {/* Aspect Ratio Container: Responsive on all screens */}
      <div className="mykidzo-hero-aspect-container">
        <AnimatePresence initial={false}>
          <motion.div
            key={current}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              willChange: 'opacity, transform',
              transform: 'translateZ(0)'
            }}
          >
            {/* Banner Background Image */}
            <picture style={{ display: 'block', width: '100%', height: '100%' }}>
              {(cleanMobile || cleanDesktop) && (
                <source
                  media="(max-width: 768px)"
                  srcSet={cleanMobile || cleanDesktop}
                />
              )}
              <img
                src={cleanDesktop || cleanMobile || '/assets/banners/toy_frame_banner.jpg'}
                alt={currentSlide.title || 'My Cart Banner'}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  display: 'block',
                  imageRendering: '-webkit-optimize-contrast',
                  transform: 'translateZ(0)',
                  backfaceVisibility: 'hidden'
                }}
                onError={(e) => {
                  if (!e.currentTarget.src.includes('toy_frame_banner.jpg')) {
                    e.currentTarget.src = '/assets/banners/toy_frame_banner.jpg';
                  }
                }}
              />
            </picture>

            {/* Subtle soft vignette overlay in center for maximum text legibility & pop */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.28) 0%, rgba(0, 0, 0, 0.1) 50%, rgba(0, 0, 0, 0) 75%)',
                pointerEvents: 'none',
                zIndex: 2
              }}
            />

            {/* CENTER CONTENT: Title & Description in Pure White (No shadows, no buttons, no badges) */}
            <div className="mykidzo-hero-center-content">
              <h1 className="mykidzo-hero-title">
                {currentSlide.title || 'Where Imagination Comes To Play'}
              </h1>

              <p className="mykidzo-hero-desc">
                {currentSlide.description || 'Explore certified child-safe wooden toys, STEM puzzles, and fun playsets designed to spark boundless creativity in every child.'}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

export default PremiumHero;
