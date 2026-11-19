import React, { Suspense } from 'react';
import '../styles/globals.css';
import '../styles/App.css';
import Providers from '../components/Providers';
import PageProgressBar from '../components/PageProgressBar';

export const viewport = {
  themeColor: '#a24c1b',
  width: 'device-width',
  initialScale: 1.0,
};

export const metadata = {
  metadataBase: new URL('https://mykidzo.com'),
  title: 'Mykidzo | Safe, Creative & Educational Toys for Kids',
  description: "Discover India's favorite toy store. Safe, BIS-certified, non-toxic STEM toys, building blocks, RC cars, soft plushies, and baby learning toys for joyful childhoods.",
  keywords: 'Mykidzo, toys for kids, educational toys, STEM toys, magnetic tiles, RC cars, plush toys, Montessori toys, wooden toys, baby toys India',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/mykidzo_favicon.png?v=3', sizes: '512x512', type: 'image/png' },
      { url: '/favicon-32x32.png?v=3', sizes: '32x32', type: 'image/png' },
      { url: '/favicon.ico?v=3' },
    ],
    shortcut: '/mykidzo_favicon.png?v=3',
    apple: [
      { url: '/apple-touch-icon.png?v=3', sizes: '180x180', type: 'image/png' }
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    url: 'https://mykidzo.com/',
    title: 'Mykidzo | Safe, Creative & Educational Toys for Kids',
    description: "Discover India's favorite toy store. Safe, BIS-certified, non-toxic STEM toys, building blocks, RC cars, soft plushies, and baby learning toys for joyful childhoods.",
    siteName: 'Mykidzo',
    images: [{ url: '/og-image.png' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mykidzo | Safe, Creative & Educational Toys for Kids',
    description: "Discover India's favorite toy store. Safe, BIS-certified, non-toxic STEM toys, building blocks, RC cars, soft plushies, and baby learning toys for joyful childhoods.",
    images: ['/og-image.png'],
  }
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Mykidzo",
  "alternateName": "Mykidzo Store",
  "url": "https://mykidzo.com",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://mykidzo.com/products?search={search_term_string}",
    "query-input": "required name=search_term_string"
  }
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Mykidzo",
  "url": "https://mykidzo.com",
  "logo": "https://mykidzo.com/logo.png",
  "slogan": "Brand Of Problem Solving",
  "description": "Mykidzo is a purpose-driven brand built around a simple belief: everyday problems deserve better solutions.",
  "sameAs": [
    "https://www.instagram.com/my_kidzo",
    "https://www.facebook.com/share/1EV3fKwqBa/"
  ]
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Mykidzo Store",
  "image": "https://mykidzo.com/logo.png",
  "url": "https://mykidzo.com",
  "telephone": "+91 89218 52923",
  "priceRange": "₹₹",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Kechery",
    "addressLocality": "Thrissur District",
    "addressRegion": "Kerala",
    "postalCode": "680 501",
    "addressCountry": "IN"
  },
  "openingHoursSpecification": {
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday"
    ],
    "opens": "09:00",
    "closes": "20:00"
  }
};

const sitelinksSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "itemListElement": [
    {
      "@type": "SiteNavigationElement",
      "position": 1,
      "name": "Featured Products",
      "description": "Explore Mykidzo premium collections.",
      "url": "https://mykidzo.com/products"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 2,
      "name": "Best Sellers & All Products",
      "description": "Browse Mykidzo's top-rated products, smart gadgets, and trending essentials.",
      "url": "https://mykidzo.com/products"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 3,
      "name": "Track Your Order",
      "description": "Track your Mykidzo shipment and purchase delivery status in real time.",
      "url": "https://mykidzo.com/order-tracking"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 4,
      "name": "About Mykidzo",
      "description": "Learn about Mykidzo — a purpose-driven brand built to solve everyday problems.",
      "url": "https://mykidzo.com/about"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 5,
      "name": "Help & FAQs",
      "description": "Get instant support, shipping guidelines, and return policy info.",
      "url": "https://mykidzo.com/faq"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 6,
      "name": "Contact Support",
      "description": "Reach out to the Mykidzo team for customer service or inquiries.",
      "url": "https://mykidzo.com/contact"
    }
  ]
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect to external asset servers */}
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        
        {/* Custom premium Google Fonts used in the storefront */}
        <link 
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Outfit:wght@300;400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&family=Poppins:wght@300;400;500;600;700;800;900&display=swap" 
          rel="stylesheet" 
        />
        
        {/* Font Awesome Icons */}
        <link 
          rel="stylesheet" 
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" 
        />

        {/* Google Search Sitelinks & Search Box JSON-LD Schemas */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(sitelinksSchema) }}
        />
      </head>
      <body style={{ margin: 0, padding: 0 }} suppressHydrationWarning>
        <Providers>
          <Suspense fallback={null}>
            <PageProgressBar />
          </Suspense>
          {children}
        </Providers>
      </body>
    </html>
  );
}
