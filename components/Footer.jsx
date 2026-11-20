import React, { useState, useEffect } from 'react';
import { Link } from '@/hooks/useRouterShim';
import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAlert } from '@/context/AlertContext';
import { useTheme } from '@/context/ThemeContext';

import { API_BASE_URL } from '@/config';
import { trackMetaPixelEvent } from '@/lib/meta-pixel';
const defaultLogo = '/logo.png';

const Footer = () => {
  const { showAlert } = useAlert();
  const { isJewels } = useTheme();
  const [categories, setCategories] = useState([]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [brandName, setBrandName] = useState('Mykidzo');

  useEffect(() => {
    const updateBranding = () => {
      try {
        const savedSettingsStr = localStorage.getItem('vaugun_invoice_settings');
        if (savedSettingsStr) {
          const settings = JSON.parse(savedSettingsStr);
          if (settings.companyLogo) {
            setLogoUrl(settings.companyLogo);
          } else {
            setLogoUrl('');
          }
          if (settings.companyName) {
            setBrandName(settings.companyName);
          } else {
            setBrandName('Mykidzo');
          }
          return;
        }
      } catch (e) {
        console.error('Error loading branding settings in footer:', e);
      }
      setLogoUrl('');
      setBrandName('Mykidzo');
    };

    updateBranding();

    window.addEventListener('storage', updateBranding);
    window.addEventListener('logo_updated', updateBranding);
    window.addEventListener('vaugun_settings_updated', updateBranding);

    setIsMobile(window.innerWidth < 768);
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);

    const fetchCategories = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/categories`);
        const data = await res.json();
        if (data.success) {
          setCategories(data.data);
        }
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    };
    fetchCategories();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('storage', updateBranding);
      window.removeEventListener('logo_updated', updateBranding);
      window.removeEventListener('vaugun_settings_updated', updateBranding);
    };
  }, []);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;

    setSubmittingNewsletter(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/newsletter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail })
      });
      const data = await res.json();
      if (data.success) {
        // Track Meta Pixel Lead Event
        try {
          trackMetaPixelEvent('Lead', {
            content_name: 'Newsletter Subscription',
            content_category: 'Footer Newsletter',
            value: 0,
            currency: 'INR'
          }, { email: newsletterEmail.trim() });
        } catch (err) {
          // Non-blocking
        }

        showAlert(data.message || 'Successfully subscribed! ✉️', 'Newsletter');
        setNewsletterEmail('');
      } else {
        showAlert(data.message || 'Subscription failed.', 'Newsletter Error');
      }
    } catch (err) {
      console.error(err);
      showAlert('Subscription failed. Connection issue.', 'Network Error');
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  const dynamicCategoryLinks = React.useMemo(() => {
    if (categories && categories.length > 0) {
      return categories.slice(0, 5).map(cat => ({
        label: cat.name.charAt(0).toUpperCase() + cat.name.slice(1),
        to: `/products?category=${encodeURIComponent(cat.name)}`
      }));
    }
    return [];
  }, [categories]);

  return (
    <footer className="footer-root newsletter-animated-bg" style={{
      color: '#ffffff',
      backgroundColor: isJewels ? '#8b2c45' : '#431407',
      paddingTop: '5rem',
      paddingBottom: '2.5rem',
      position: 'relative',
      fontFamily: '"Poppins", sans-serif',
      borderTop: '1px solid rgba(255, 255, 255, 0.15)', // White Accent Top Border
      boxSizing: 'border-box'
    }}>
      <div className="container" style={{ maxWidth: '1560px', margin: '0 auto', boxSizing: 'border-box' }}>
        
        {/* Main 4-Column Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr 1.2fr 1fr',
          gap: 'clamp(2rem, 3.5vw, 4rem)',
          paddingBottom: '4rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          
          {/* Column 1: Brand Info with Logo only */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '440px' }}>
            <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', width: 'fit-content' }}>
              <img 
                src="/mykidzo_white_logo.png" 
                alt="Mykidzo Logo" 
                style={{ height: isMobile ? '52px' : '64px', width: 'auto', objectFit: 'contain', display: 'block' }}
              />
            </Link>
            <p style={{
              fontSize: '0.92rem',
              color: 'rgba(255, 255, 255, 0.82)',
              lineHeight: 1.65,
              margin: '0.5rem 0 0 0'
            }}>
              Mykidzo — India's favorite kids & toy brand. We bring safe, BIS-certified, non-toxic STEM toys, educational puzzles, building blocks, and creative play essentials that spark curiosity and joyful childhoods.
            </p>

            {/* Direct Contact Coordinates */}
            <div style={{
              fontSize: '0.85rem',
              color: 'rgba(255, 255, 255, 0.85)',
              lineHeight: 1.6,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
              marginTop: '0.25rem',
              padding: '0.65rem 0.85rem',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.08)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <i className="fa-solid fa-location-dot" style={{ fontSize: '13px', color: '#ffb703' }}></i>
                <span>Kechery, Thrissur District, Pin: 680 501</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <i className="fa-solid fa-phone" style={{ fontSize: '13px', color: '#ffb703' }}></i>
                <span>Contact: <a href="tel:8921852923" style={{ color: '#ffffff', textDecoration: 'none', fontWeight: 700 }}>+91 89218 52923</a></span>
              </div>
            </div>
            
            {/* Social Links */}
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.25rem' }}>
              {[
                {
                  name: 'Instagram',
                  icon: <i className="fa-brands fa-instagram" style={{ fontSize: '18px' }}></i>,
                  href: 'https://www.instagram.com/my_kidzo',
                  comingSoon: false
                },
                {
                  name: 'Facebook',
                  icon: <i className="fa-brands fa-facebook-f" style={{ fontSize: '16px' }}></i>,
                  href: 'https://www.facebook.com/share/1EV3fKwqBa/',
                  comingSoon: false
                },
                {
                  name: 'WhatsApp',
                  icon: <i className="fa-brands fa-whatsapp" style={{ fontSize: '18px' }}></i>,
                  href: 'https://wa.me/918921852923',
                  comingSoon: false
                }
              ].map((social, i) => (
                <a
                  key={i}
                  href={social.comingSoon ? '#coming-soon' : social.href}
                  aria-label={social.comingSoon ? `${social.name} (Coming Soon)` : `Follow MYKIDZO on ${social.name}`}
                  title={social.comingSoon ? `${social.name} (Coming Soon)` : `Contact MYKIDZO on ${social.name}`}
                  target={social.comingSoon ? undefined : "_blank"}
                  rel={social.comingSoon ? undefined : "noopener noreferrer"}
                  onClick={(e) => {
                    if (social.comingSoon) {
                      e.preventDefault();
                      showAlert(`Our ${social.name} page is coming soon! Stay tuned. ✨`, 'Coming Soon');
                    }
                  }}
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'rgba(255, 255, 255, 0.8)',
                    transition: 'all 0.3s ease',
                    textDecoration: 'none',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#ffffff';
                    e.currentTarget.style.color = '#a24c1b';
                    e.currentTarget.style.transform = 'translateY(-3px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                    e.currentTarget.style.color = 'rgba(255, 255, 255, 0.8)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Column 2: Categories */}
          <div>
            <h4 style={{
              fontSize: '0.85rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              color: '#ffffff', // Clean Premium White
              marginBottom: '1.5rem',
              marginTop: 0
            }}>Shop Now</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {dynamicCategoryLinks.map((link, i) => (
                <li key={i} style={{ marginBottom: '0.8rem' }}>
                  <Link to={link.to} style={{
                    color: 'rgba(255, 255, 255, 0.88)',
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                    transition: 'all 0.25s ease',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }} onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.transform = 'translateX(6px)';
                  }} onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'rgba(255, 255, 255, 0.88)';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Customer Care / Support */}
          <div>
            <h4 style={{
              fontSize: '0.85rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              color: '#ffffff', // Clean Premium White
              marginBottom: '1.5rem',
              marginTop: 0
            }}>Support</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {[
                { label: 'About MYKIDZO', to: '/about' },
                { label: 'Contact Us', to: '/contact' },
                { label: 'Help & FAQs', to: '/faq' },
                { label: 'Shipping Policy', to: '/shipping-policy' },
                { label: 'Returns & Exchanges', to: '/returns-exchanges' }
              ].map((link, i) => (
                <li key={i} style={{ marginBottom: '0.8rem' }}>
                  <Link to={link.to} style={{
                    color: 'rgba(255, 255, 255, 0.88)',
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                    transition: 'all 0.25s ease',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }} onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.transform = 'translateX(6px)';
                  }} onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'rgba(255, 255, 255, 0.88)';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Legal / Policies */}
          <div>
            <h4 style={{
              fontSize: '0.85rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              color: '#ffffff', // Clean Premium White
              marginBottom: '1.5rem',
              marginTop: 0
            }}>Legal</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {[
                { label: 'Privacy Policy', to: '/privacy-policy' },
                { label: 'Terms of Service', to: '/terms-of-service' },
                { label: 'Refund Policy', to: '/refund-policy' }
              ].map((link, i) => (
                <li key={i} style={{ marginBottom: '0.8rem' }}>
                  <Link to={link.to} style={{
                    color: 'rgba(255, 255, 255, 0.88)',
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                    transition: 'all 0.25s ease',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }} onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.transform = 'translateX(6px)';
                  }} onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'rgba(255, 255, 255, 0.88)';
                    e.currentTarget.style.transform = 'translateX(0)';
                  }}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom copyright row */}
        <div style={{
          paddingTop: '2.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1.5rem',
          fontSize: '0.85rem',
          color: 'rgba(255, 255, 255, 0.75)'
        }}>
          <div style={{ fontSize: '0.76rem', color: 'rgba(255, 255, 255, 0.75)', letterSpacing: '0.6px', fontWeight: 500 }}>
            &copy; 2026 Mykidzo | powered by <a href="https://clixdot.com/" target="_blank" rel="noopener noreferrer" style={{ color: '#ffffff', textDecoration: 'underline', fontWeight: 700, transition: 'color 0.2s' }}>CLIXDOT</a>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.85)', fontWeight: 700, marginRight: '0.25rem' }}>Secure Payments:</span>
            
            {/* Razorpay Badge */}
            <div style={{ padding: '0.25rem 0.6rem', backgroundColor: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.35rem', height: '22px' }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.5px' }}>Razorpay</span>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#3b82f6' }}></div>
            </div>

            {/* UPI Badge */}
            <div style={{ padding: '0.25rem 0.5rem', backgroundColor: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.5px', fontStyle: 'italic' }}>UPI</span>
            </div>

            {/* Visa Badge */}
            <div style={{ padding: '0.25rem 0.5rem', backgroundColor: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 900, color: '#1a1f71', backgroundColor: '#ffffff', padding: '0px 4px', borderRadius: '3px' }}>VISA</span>
            </div>

            {/* Mastercard Badge */}
            <div style={{ padding: '0.25rem 0.5rem', backgroundColor: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', height: '22px', display: 'flex', alignItems: 'center', gap: '2px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#eb001b' }}></div>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ff5f00', marginLeft: '-4px' }}></div>
              <span style={{ fontSize: '0.6rem', color: '#ffffff', fontWeight: 700 }}>mc</span>
            </div>

            {/* RuPay Badge */}
            <div style={{ padding: '0.25rem 0.5rem', backgroundColor: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '6px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.5px' }}>RuPay</span>
            </div>
          </div>
        </div>

      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        @media (max-width: 768px) {
          .footer-root {
            text-align: center !important;
            padding-top: 4rem !important;
            padding-bottom: 100px !important;
          }
          .footer-root ul {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
          }
          .footer-root div {
            justify-content: center !important;
          }
          .footer-root > .container > div:first-child {
            grid-template-columns: 1fr !important;
            gap: 3rem !important;
          }
          .footer-root > .container > div:first-child > div:first-child {
            align-items: center !important;
          }
          .footer-root form {
            max-width: 320px;
            margin: 0 auto;
          }
          .footer-root > .container > div:last-child {
            flex-direction: column !important;
            text-align: center !important;
            gap: 1.25rem !important;
          }
        }
      `}} />
    </footer>
  );
};

export default Footer;

