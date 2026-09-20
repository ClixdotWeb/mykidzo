'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Target, Eye, Lightbulb, CheckCircle2, ShieldCheck, HeartHandshake, 
  Sparkles, ArrowRight, Compass, Award, HelpCircle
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

  const commitments = [
    {
      title: "100% Child Safety First",
      desc: "Every toy is BIS certified (IS 9873 compliant), made from non-toxic, BPA-free materials with smooth, safe edges.",
      icon: ShieldCheck,
      color: "#2563eb",
      bgColor: "#eff6ff"
    },
    {
      title: "Inspiring STEM & Creative Play",
      desc: "We design and curate toys that nurture spatial intelligence, engineering curiosity, and imaginative storytelling.",
      icon: Lightbulb,
      color: "#d97706",
      bgColor: "#fef3c7"
    },
    {
      title: "Screen-Free Discovery",
      desc: "We empower children to engage their hands, senses, and minds in active tactile play rather than digital screens.",
      icon: Sparkles,
      color: "#1b52a4",
      bgColor: "#dbeafe"
    },
    {
      title: "Parent-Approved Durability",
      desc: "Built to survive energetic play sessions, drops, and enthusiastic experiments without breaking.",
      icon: Award,
      color: "#059669",
      bgColor: "#ecfdf5"
    },
    {
      title: "Smiles Delivered Across India",
      desc: "Fast, reliable dispatch, premium gift-ready packaging, and dedicated parent support for every order.",
      icon: HeartHandshake,
      color: "#e11d48",
      bgColor: "#ffe4e6"
    }
  ];

  return (
    <div style={{ backgroundColor: '#fafafa', minHeight: '100vh', paddingBottom: '5rem', fontFamily: '"Poppins", sans-serif' }}>
      {/* SubPage Header */}
      <SubPageHeader 
        title="About Mykidzo" 
        subtitle="Play, Learn & Grow" 
      />

      <div style={{ maxWidth: '1560px', margin: '0 auto', padding: '0 1.25rem', boxSizing: 'border-box' }}>
        <Breadcrumbs items={[{ name: 'About Mykidzo', url: '/about' }]} />
        
        {/* Brand Slogan Hero Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            marginTop: '2rem',
            marginBottom: '3rem',
            padding: '2.5rem 2rem',
            borderRadius: '28px',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #0284c7 100%)',
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 20px 40px rgba(2, 132, 199, 0.18)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <div style={{
            position: 'absolute',
            top: '-20px',
            right: '-20px',
            width: '180px',
            height: '180px',
            borderRadius: '50%',
            backgroundColor: 'rgba(253, 224, 71, 0.2)',
            filter: 'blur(30px)',
            pointerEvents: 'none'
          }} />

          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            color: '#ffffff',
            fontSize: '0.68rem',
            fontWeight: 800,
            padding: '0.22rem 0.75rem',
            borderRadius: '100px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '1rem'
          }}>
            <Sparkles size={12} /> THE MYKIDZO PROMISE
          </span>

          <h1 style={{
            fontSize: 'clamp(1.75rem, 4vw, 2.75rem)',
            fontWeight: 900,
            margin: '0 0 1rem 0',
            letterSpacing: '-0.5px',
            lineHeight: 1.2
          }}>
            Sparking Joy, Curiosity & Imagination
          </h1>

          <div style={{
            width: '60px',
            height: '3px',
            backgroundColor: 'rgba(255, 255, 255, 0.4)',
            margin: '0 auto 1.5rem auto',
            borderRadius: '2px'
          }} />

          <p style={{
            fontSize: 'clamp(0.95rem, 2vw, 1.1rem)',
            color: 'rgba(255, 255, 255, 0.95)',
            maxWidth: '780px',
            margin: '0 auto',
            lineHeight: 1.7,
            fontWeight: 500
          }}>
            “Childhood is an extraordinary adventure. Every toy we create is built to inspire little dreamers to explore, build, and smile brighter.”
          </p>
        </motion.div>

        {/* Section 1: About MYKIDZO Narrative */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '28px',
            padding: 'clamp(1.75rem, 4vw, 3rem)',
            marginBottom: '3rem',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.04)',
            border: '1px solid #f1f5f9'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Compass size={22} />
            </div>
            <h2 style={{ fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Welcome to Mykidzo
            </h2>
          </div>

          <p style={{ fontSize: '1.05rem', lineHeight: 1.8, color: '#334155', marginBottom: '1.25rem', fontWeight: 500 }}>
            At <strong>Mykidzo</strong>, we believe play is the most powerful way children learn, grow, and connect with the world around them.
          </p>

          <p style={{ fontSize: '0.98rem', lineHeight: 1.8, color: '#475569', marginBottom: '1.25rem' }}>
            Founded with a passion for creative child development, Mykidzo designs and curates safe, engaging, and enriching toys for every developmental stage—from sensory wooden Montessori sets for infants to complex STEM robotics, magnetic building blocks, and high-speed RC adventures for curious young explorers.
          </p>

          <p style={{ fontSize: '0.98rem', lineHeight: 1.8, color: '#475569', marginBottom: '1.25rem' }}>
            We hold ourselves to the highest standards of safety: every toy in our collection is rigorously tested, BIS certified, 100% non-toxic, and free from BPA, phthalates, and sharp edges.
          </p>

          <p style={{ fontSize: '0.98rem', lineHeight: 1.8, color: '#475569', marginBottom: '1.75rem' }}>
            Whether you are choosing a baby shower gift, an educational birthday surprise, or an exciting weekend activity, Mykidzo is here to fill your family's home with joy, wonder, and unforgettable playtime memories.
          </p>

          {/* Highlight Callout Box */}
          <div style={{
            padding: '1.25rem 1.5rem',
            borderRadius: '20px',
            backgroundColor: '#eff6ff',
            borderLeft: '4px solid #2563eb',
            fontSize: '1.05rem',
            fontWeight: 700,
            color: '#1e3a8a',
            lineHeight: 1.6
          }}>
            Mykidzo: Safe toys, curious minds, and endless childhood smiles.
          </div>
        </motion.div>

        {/* Section 2 & 3: Vision & Mission Dual Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem',
          marginBottom: '3rem'
        }}>
          {/* Vision Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '28px',
              padding: '2rem',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.04)',
              border: '1px solid #f1f5f9',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                backgroundColor: '#fef3c7',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Eye size={22} />
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Our Vision
              </h2>
            </div>

            <p style={{ fontSize: '0.98rem', lineHeight: 1.8, color: '#334155', marginBottom: '1rem', fontWeight: 500 }}>
              To be India's most beloved and trusted toy brand, renowned for nurturing childhood creativity, curiosity, and joyful discovery.
            </p>

            <p style={{ fontSize: '0.95rem', lineHeight: 1.7, color: '#64748b', margin: 0 }}>
              We envision a world where every child grows up with safe, inspiring toys that spark a lifelong love for learning and imagination.
            </p>
          </motion.div>

          {/* Mission Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '28px',
              padding: '2rem',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.04)',
              border: '1px solid #f1f5f9',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                backgroundColor: '#dbeafe',
                color: '#1b52a4',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Target size={22} />
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Our Mission
              </h2>
            </div>

            <p style={{ fontSize: '0.98rem', lineHeight: 1.8, color: '#334155', margin: 0, fontWeight: 500 }}>
              To design, craft, and deliver 100% child-safe, high-quality, and affordable toys that turn playtime into an enriching educational adventure for every Indian family.
            </p>
          </motion.div>
        </div>

        {/* Section 4: Our Core Commitments */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '28px',
            padding: 'clamp(1.75rem, 4vw, 3rem)',
            marginBottom: '3rem',
            boxShadow: '0 10px 30px rgba(0, 0, 0, 0.04)',
            border: '1px solid #f1f5f9'
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
              What Drives Us
            </span>
            <h2 style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.1rem)', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0 0' }}>
              Our Guiding Commitments
            </h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.25rem'
          }}>
            {commitments.map((item, index) => {
              const IconComp = item.icon;
              return (
                <div
                  key={index}
                  style={{
                    padding: '1.5rem',
                    borderRadius: '20px',
                    backgroundColor: '#fafafa',
                    border: '1px solid #f1f5f9',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem'
                  }}
                >
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    backgroundColor: item.bgColor,
                    color: item.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <IconComp size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: '0.88rem', color: '#64748b', margin: 0, lineHeight: 1.6 }}>
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Section 5: Core Philosophy Callout */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          style={{
            borderRadius: '28px',
            backgroundColor: '#0f172a',
            backgroundImage: 'radial-gradient(circle at top right, #1e3a8a 0%, #0f172a 100%)',
            padding: 'clamp(2rem, 5vw, 3.5rem)',
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 20px 40px rgba(15, 23, 42, 0.15)'
          }}
        >
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            backgroundColor: 'rgba(234, 179, 8, 0.15)',
            color: '#eab308',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem auto'
          }}>
            <Sparkles size={28} />
          </div>

          <p style={{ fontSize: '1.1rem', color: 'rgba(255, 255, 255, 0.7)', margin: '0 0 0.5rem 0', fontWeight: 600 }}>
            Our promise to every parent:
          </p>
          <h2 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', fontWeight: 900, color: '#ffffff', margin: '0 0 2rem 0', lineHeight: 1.3 }}>
            “Inspiring little dreamers to build, imagine & smile.”
          </h2>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/products"
              style={{
                padding: '0.9rem 2rem',
                borderRadius: '100px',
                backgroundColor: '#f59e0b',
                color: '#0f172a',
                fontSize: '0.92rem',
                fontWeight: 800,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 8px 20px rgba(245, 158, 11, 0.3)',
                transition: 'all 0.25s ease'
              }}
            >
              Explore All Toys <ArrowRight size={16} />
            </Link>
            <Link
              to="/contact"
              style={{
                padding: '0.9rem 2rem',
                borderRadius: '100px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                fontSize: '0.92rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.25s ease'
              }}
            >
              Get in Touch
            </Link>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
