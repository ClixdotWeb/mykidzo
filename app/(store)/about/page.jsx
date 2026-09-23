'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Target, Eye, Lightbulb, CheckCircle2, ShieldCheck, HeartHandshake, 
  Sparkles, ArrowRight, Compass, Award, Star, Smile, Box,
  Zap, Rocket, BookOpen, Layers, Check, ShoppingBag, MessageCircle
} from 'lucide-react';
import { Link } from '@/hooks/useRouterShim';
import useDocumentSEO from '@/hooks/useDocumentSEO';
import SubPageHeader from '@/components/SubPageHeader';
import Breadcrumbs from '@/components/Breadcrumbs';

export default function AboutPage() {
  useDocumentSEO({
    title: 'About Mykidzo — Sparking Joy & Imagination',
    description: 'Mykidzo is a premier kids & toys brand dedicated to child development, safe play, and inspiring young minds through STEM, creative building, and joyful discovery.',
    schema: {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      "name": "About Mykidzo",
      "description": "Mykidzo is a premier kids & toys brand dedicated to child development, safe play, and inspiring young minds.",
      "publisher": {
        "@type": "Organization",
        "name": "Mykidzo",
        "slogan": "Play, Learn & Grow"
      }
    }
  });

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 900);
    const handleResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const stats = [
    { value: '50,000+', label: 'Smiles Delivered', sub: 'Across 4,000+ Indian pincodes', icon: Smile, color: '#a24c1b', bg: 'rgba(162, 76, 27, 0.08)' },
    { value: '100%', label: 'BIS Certified', sub: 'IS 9873 safety standard compliant', icon: ShieldCheck, color: '#a24c1b', bg: 'rgba(162, 76, 27, 0.08)' },
    { value: '4.9 / 5.0', label: 'Parent Love Rating', sub: 'Rated by 12,000+ happy parents', icon: Star, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.08)' },
    { value: '200+', label: 'Screen-Free Toys', sub: 'Designed for active discovery', icon: Sparkles, color: '#7c3aed', bg: 'rgba(124, 58, 237, 0.08)' }
  ];

  const pillars = [
    {
      title: "100% Child Safety First",
      tag: "Zero Compromise",
      desc: "Every toy is rigorously BIS certified (IS 9873), made with food-grade non-toxic dyes, BPA-free ABS polymers, and satin-smooth rounded edges.",
      icon: ShieldCheck,
      color: "#a24c1b",
      bg: "linear-gradient(135deg, rgba(162, 76, 27, 0.12) 0%, rgba(162, 76, 27, 0.02) 100%)",
      borderColor: "rgba(162, 76, 27, 0.18)",
      iconBg: "rgba(162, 76, 27, 0.1)"
    },
    {
      title: "STEM & Cognitive Growth",
      tag: "Future Ready",
      desc: "Carefully curated to nurture spatial reasoning, problem-solving dexterity, and early scientific inquiry through delightful hands-on building.",
      icon: Lightbulb,
      color: "#d97706",
      bg: "linear-gradient(135deg, rgba(217, 119, 6, 0.12) 0%, rgba(217, 119, 6, 0.02) 100%)",
      borderColor: "rgba(217, 119, 6, 0.18)",
      iconBg: "rgba(217, 119, 6, 0.1)"
    },
    {
      title: "100% Screen-Free Discovery",
      tag: "Active Play",
      desc: "We rescue childhood from mindless smartphone scrolling by delivering vibrant sensory stimulation, tactile puzzles, and physical engineering challenges.",
      icon: Sparkles,
      color: "#7c3aed",
      bg: "linear-gradient(135deg, rgba(124, 58, 237, 0.12) 0%, rgba(124, 58, 237, 0.02) 100%)",
      borderColor: "rgba(124, 58, 237, 0.18)",
      iconBg: "rgba(124, 58, 237, 0.1)"
    },
    {
      title: "Built for Energetic Play",
      tag: "Parent Approved",
      desc: "Engineered with reinforced drop-tested structures to effortlessly survive accidental falls, active playrooms, and energetic sibling adventures.",
      icon: Award,
      color: "#059669",
      bg: "linear-gradient(135deg, rgba(5, 150, 105, 0.12) 0%, rgba(5, 150, 105, 0.02) 100%)",
      borderColor: "rgba(5, 150, 105, 0.18)",
      iconBg: "rgba(5, 150, 105, 0.1)"
    }
  ];

  const highlights = [
    "Non-toxic, BPA-free and 100% lead-safe materials",
    "Encourages tactile learning and fine motor development",
    "Tested and certified to Indian & international standards",
    "Curated by early childhood development advocates"
  ];

  return (
    <div style={{ backgroundColor: '#FAF8F5', minHeight: '100vh', paddingBottom: '5rem', fontFamily: '"Poppins", -apple-system, BlinkMacSystemFont, sans-serif' }}>
      {/* SubPage Header */}
      <SubPageHeader 
        title="About Mykidzo" 
        subtitle="Where Wonder Begins & Imagination Takes Flight" 
      />

      <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '0 1.25rem', boxSizing: 'border-box' }}>
        <Breadcrumbs items={[{ name: 'About Mykidzo', url: '/about' }]} />
        
        {/* HERO STORYTELLING BANNER */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          style={{
            marginTop: '1.5rem',
            marginBottom: '2.5rem',
            padding: isMobile ? '2.5rem 1.5rem' : '4rem 3.5rem',
            borderRadius: isMobile ? '24px' : '36px',
            background: 'linear-gradient(135deg, #3d1205 0%, #541c09 40%, #7c2d12 75%, #6b2c0d 100%)',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(67, 20, 7, 0.35)',
            boxSizing: 'border-box'
          }}
        >
          {/* Ambient decorative glowing blobs */}
          <div style={{
            position: 'absolute',
            top: '-10%',
            right: '-5%',
            width: '380px',
            height: '380px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(162, 76, 27, 0.3) 0%, rgba(162, 76, 27, 0) 70%)',
            filter: 'blur(40px)',
            pointerEvents: 'none'
          }} />
          <div style={{
            position: 'absolute',
            bottom: '-15%',
            left: '10%',
            width: '320px',
            height: '320px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(249, 115, 22, 0.35) 0%, rgba(249, 115, 22, 0) 70%)',
            filter: 'blur(40px)',
            pointerEvents: 'none'
          }} />

          <div style={{ position: 'relative', zIndex: 2, maxWidth: '880px', margin: '0 auto', textAlign: 'center' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(10px)',
              color: '#e8ceb9',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '0.35rem 1rem',
              borderRadius: '100px',
              textTransform: 'uppercase',
              letterSpacing: '1.2px',
              marginBottom: '1.5rem'
            }}>
              <Sparkles size={14} color="#b85820" /> THE MYKIDZO PHILOSOPHY
            </span>

            <h1 style={{
              fontSize: 'clamp(2rem, 5vw, 3.4rem)',
              fontWeight: 900,
              margin: '0 0 1.25rem 0',
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
              color: '#ffffff'
            }}>
              Sparking Pure Joy, Curiosity & Imagination
            </h1>

            <p style={{
              fontSize: 'clamp(1rem, 2.2vw, 1.2rem)',
              color: 'rgba(255, 255, 255, 0.88)',
              margin: '0 auto 2.25rem auto',
              lineHeight: 1.7,
              fontWeight: 400,
              maxWidth: '740px'
            }}>
              Every child is born with an infinite universe of curiosity. We build joyful, screen-free, brain-stimulating toys that empower little dreamers to explore, build, and grow with unwavering confidence.
            </p>

            {/* Quick Floating Trust Badges */}
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                padding: '0.45rem 1rem',
                borderRadius: '100px',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.15)'
              }}>
                <ShieldCheck size={16} color="#fb923c" /> 100% Non-Toxic & Safe
              </div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                padding: '0.45rem 1rem',
                borderRadius: '100px',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.15)'
              }}>
                <Lightbulb size={16} color="#fbbf24" /> STEM & Brain Development
              </div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                padding: '0.45rem 1rem',
                borderRadius: '100px',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.15)'
              }}>
                <Award size={16} color="#34d399" /> BIS (IS 9873) Certified
              </div>
            </div>
          </div>
        </motion.div>

        {/* TRUST & IMPACT COUNTERS BAR */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
          gap: isMobile ? '0.75rem' : '1.25rem',
          marginBottom: '3.5rem'
        }}>
          {stats.map((st, i) => {
            const IconC = st.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '22px',
                  padding: isMobile ? '1.25rem 1rem' : '1.5rem 1.25rem',
                  border: '1px solid rgba(10, 10, 10, 0.06)',
                  boxShadow: '0 8px 24px rgba(10, 10, 10, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                  boxSizing: 'border-box'
                }}
              >
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  backgroundColor: st.bg,
                  color: st.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: `0 4px 12px ${st.bg}`
                }}>
                  <IconC size={22} />
                </div>
                <div>
                  <div style={{ fontSize: isMobile ? '1.4rem' : '1.75rem', fontWeight: 900, color: '#0f172a', lineHeight: 1.15 }}>
                    {st.value}
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#334155', marginTop: '0.2rem' }}>
                    {st.label}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.1rem' }}>
                    {st.sub}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* THE MYKIDZO STORY - SPLIT NARRATIVE SECTION */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.2fr 0.8fr',
          gap: isMobile ? '2rem' : '2.5rem',
          alignItems: 'center',
          marginBottom: '4rem'
        }}>
          {/* Left: Engaging Story */}
          <motion.div
            initial={{ opacity: 0, x: -25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '28px',
              padding: isMobile ? '2rem 1.5rem' : '3rem',
              border: '1px solid rgba(10, 10, 10, 0.06)',
              boxShadow: '0 12px 35px rgba(10, 10, 10, 0.03)'
            }}
          >
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              color: '#a24c1b',
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              display: 'inline-block',
              marginBottom: '0.5rem'
            }}>
              OUR FOUNDING STORY
            </span>

            <h2 style={{
              fontSize: 'clamp(1.6rem, 3.5vw, 2.3rem)',
              fontWeight: 900,
              color: '#0f172a',
              lineHeight: 1.25,
              margin: '0 0 1.25rem 0',
              letterSpacing: '-0.02em'
            }}>
              Born from a Parent’s Wish for Meaningful, Safe Play
            </h2>

            <p style={{ fontSize: '1rem', lineHeight: 1.8, color: '#334155', marginBottom: '1rem', fontWeight: 500 }}>
              In a digital age overflowing with glowing smartphone screens and flimsy plastic novelties, we found ourselves asking a simple yet urgent question:
            </p>

            <blockquote style={{
              margin: '1.25rem 0',
              padding: '1.2rem 1.5rem',
              backgroundColor: 'rgba(162, 76, 27, 0.05)',
              borderLeft: '4px solid #a24c1b',
              borderRadius: '0 16px 16px 0',
              fontStyle: 'italic',
              color: '#6b2c0d',
              fontSize: '1.02rem',
              lineHeight: 1.6,
              fontWeight: 600
            }}>
              “What happened to the uninhibited magic of tactile, hands-on play that builds sharp minds and joyful memories?”
            </blockquote>

            <p style={{ fontSize: '0.96rem', lineHeight: 1.8, color: '#475569', marginBottom: '1rem' }}>
              <strong>Mykidzo</strong> was founded with a fierce promise: to create toys that we, as passionate parents, would unconditionally trust in our own children’s hands. 
            </p>

            <p style={{ fontSize: '0.96rem', lineHeight: 1.8, color: '#475569', margin: 0 }}>
              From sensory wooden Montessori toys for babies to magnetic architectural tiles, brain-boosting puzzles, and high-speed RC vehicles for energetic kids, each Mykidzo creation turns playtime into an extraordinary journey of self-discovery.
            </p>
          </motion.div>

          {/* Right: Brand Highlights & Parent Seal Card */}
          <motion.div
            initial={{ opacity: 0, x: 25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            style={{
              background: 'linear-gradient(145deg, #ffffff 0%, #faf4ef 100%)',
              borderRadius: '28px',
              padding: isMobile ? '2rem 1.5rem' : '2.75rem',
              border: '1px solid rgba(162, 76, 27, 0.15)',
              boxShadow: '0 15px 40px rgba(162, 76, 27, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.5rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #c86528 0%, #a24c1b 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 18px rgba(162, 76, 27, 0.3)'
              }}>
                <HeartHandshake size={26} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  The Mykidzo Seal
                </h3>
                <span style={{ fontSize: '0.78rem', color: '#a24c1b', fontWeight: 700 }}>
                  Handpicked & Certified with Love
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {highlights.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <div style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    backgroundColor: '#a24c1b',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '2px'
                  }}>
                    <Check size={14} strokeWidth={3} />
                  </div>
                  <span style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.5, fontWeight: 500 }}>
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <div style={{
              padding: '1.25rem',
              borderRadius: '18px',
              backgroundColor: '#ffffff',
              border: '1px dashed rgba(162, 76, 27, 0.3)',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#a24c1b' }}>
                ⭐ 100% Satisfaction Guarantee
              </div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0.25rem 0 0 0' }}>
                If you or your little one aren’t totally delighted, our parenting support team is always just a message away.
              </p>
            </div>
          </motion.div>
        </div>

        {/* WHAT SETS US APART - CORE PILLARS */}
        <div style={{ marginBottom: '4.5rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.75rem' }}>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              color: '#a24c1b',
              textTransform: 'uppercase',
              letterSpacing: '1.5px',
              display: 'inline-block',
              marginBottom: '0.5rem'
            }}>
              WHY PARENTS CHOOSE US
            </span>
            <h2 style={{
              fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
              fontWeight: 900,
              color: '#0f172a',
              margin: '0 0 0.75rem 0',
              letterSpacing: '-0.02em'
            }}>
              Our Four Guiding Pillars of Excellence
            </h2>
            <p style={{
              fontSize: '1rem',
              color: '#64748b',
              maxWidth: '650px',
              margin: '0 auto',
              lineHeight: 1.6
            }}>
              Everything we create is anchored by four unbreakable principles that keep childhood magical, safe, and enriching.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
            gap: '1.5rem'
          }}>
            {pillars.map((p, idx) => {
              const IconComp = p.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  whileHover={{ y: -5, transition: { duration: 0.2 } }}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '24px',
                    padding: isMobile ? '1.75rem 1.25rem' : '2.25rem 2rem',
                    border: `1px solid ${p.borderColor}`,
                    boxShadow: '0 10px 30px rgba(10, 10, 10, 0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    overflow: 'hidden',
                    background: p.bg
                  }}
                >
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '1.25rem'
                    }}>
                      <div style={{
                        width: '50px',
                        height: '50px',
                        borderRadius: '16px',
                        backgroundColor: p.iconBg,
                        color: p.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: `0 6px 16px ${p.iconBg}`
                      }}>
                        <IconComp size={26} />
                      </div>

                      <span style={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        color: p.color,
                        backgroundColor: '#ffffff',
                        padding: '0.3rem 0.85rem',
                        borderRadius: '100px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        {p.tag}
                      </span>
                    </div>

                    <h3 style={{
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      color: '#0f172a',
                      margin: '0 0 0.75rem 0',
                      lineHeight: 1.3
                    }}>
                      {p.title}
                    </h3>

                    <p style={{
                      fontSize: '0.94rem',
                      color: '#475569',
                      margin: 0,
                      lineHeight: 1.7
                    }}>
                      {p.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* VISION & MISSION DUAL CARDS */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
          gap: '1.75rem',
          marginBottom: '4rem'
        }}>
          {/* Vision */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '26px',
              padding: isMobile ? '1.75rem 1.5rem' : '2.5rem',
              border: '1px solid rgba(10, 10, 10, 0.06)',
              boxShadow: '0 12px 35px rgba(10, 10, 10, 0.03)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '14px',
                backgroundColor: 'rgba(245, 158, 11, 0.12)',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Eye size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#d97706', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  THE FUTURE WE ENVISION
                </span>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Our Vision
                </h3>
              </div>
            </div>

            <p style={{ fontSize: '1.02rem', lineHeight: 1.8, color: '#334155', margin: 0, fontWeight: 500 }}>
              To become India's most cherished and trusted toy brand—celebrated for nurturing curious minds, creative problem-solvers, and strong family bonds across every generation.
            </p>
          </motion.div>

          {/* Mission */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '26px',
              padding: isMobile ? '1.75rem 1.5rem' : '2.5rem',
              border: '1px solid rgba(10, 10, 10, 0.06)',
              boxShadow: '0 12px 35px rgba(10, 10, 10, 0.03)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '14px',
                backgroundColor: 'rgba(162, 76, 27, 0.12)',
                color: '#a24c1b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Target size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#a24c1b', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  OUR DAILY MISSION
                </span>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Our Mission
                </h3>
              </div>
            </div>

            <p style={{ fontSize: '1.02rem', lineHeight: 1.8, color: '#334155', margin: 0, fontWeight: 500 }}>
              To engineer and deliver 100% child-safe, premium quality, and accessible developmental toys that transform everyday living rooms into joyful centers of hands-on discovery.
            </p>
          </motion.div>
        </div>

        {/* CALL TO ACTION (CTA) BANNER */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          style={{
            borderRadius: isMobile ? '24px' : '32px',
            background: 'linear-gradient(135deg, #c86528 0%, #a24c1b 50%, #8b3e14 100%)',
            padding: isMobile ? '2.5rem 1.5rem' : '3.75rem 3rem',
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 25px 50px -10px rgba(162, 76, 27, 0.35)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Subtle pattern / circles */}
          <div style={{
            position: 'absolute',
            top: '-50px',
            left: '-50px',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            pointerEvents: 'none'
          }} />
          <div style={{
            position: 'absolute',
            bottom: '-60px',
            right: '-40px',
            width: '250px',
            height: '250px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            pointerEvents: 'none'
          }} />

          <div style={{ position: 'relative', zIndex: 2, maxWidth: '680px', margin: '0 auto' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(10px)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem auto',
              boxShadow: '0 8px 20px rgba(0,0,0,0.1)'
            }}>
              <Rocket size={28} />
            </div>

            <h2 style={{
              fontSize: 'clamp(1.75rem, 4.5vw, 2.6rem)',
              fontWeight: 900,
              margin: '0 0 1rem 0',
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              color: '#ffffff'
            }}>
              Ready to Spark Your Child’s Next Big Adventure?
            </h2>

            <p style={{
              fontSize: 'clamp(0.95rem, 2vw, 1.1rem)',
              color: 'rgba(255, 255, 255, 0.92)',
              margin: '0 auto 2.25rem auto',
              lineHeight: 1.6,
              fontWeight: 500
            }}>
              Explore our handpicked collection of safe, engaging, and brain-boosting toys built to inspire a lifetime of happy memories.
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                to="/products"
                style={{
                  padding: '1rem 2.25rem',
                  borderRadius: '100px',
                  backgroundColor: '#ffffff',
                  color: '#a24c1b',
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.15)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                }}
              >
                <ShoppingBag size={18} /> Explore Toy Collection <ArrowRight size={16} />
              </Link>
              <Link
                to="/contact"
                style={{
                  padding: '1rem 2.25rem',
                  borderRadius: '100px',
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  border: '1.5px solid rgba(255, 255, 255, 0.4)',
                  backdropFilter: 'blur(10px)',
                  color: '#ffffff',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  transition: 'background-color 0.2s ease'
                }}
              >
                <MessageCircle size={18} /> Contact Support
              </Link>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
