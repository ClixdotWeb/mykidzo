'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { captureAdParameters, ensurePixelReady, trackMetaPixelEvent } from '@/lib/meta-pixel';

export default function MetaPixelTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [activePixelId, setActivePixelId] = useState('');

  // Load settings and initialise the pixel once. The library owns injection
  // and fbq('init'), so tracking calls can never run before it is ready.
  useEffect(() => {
    let isMounted = true;

    ensurePixelReady().then(config => {
      if (!isMounted || !config) return;
      if (config.pixelId && config.isActive !== false) {
        setActivePixelId(config.pixelId);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Track route changes & capture UTM parameters. This is the only place a
  // PageView is fired, so the first page load reports exactly one.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Capture any incoming UTM parameters or fbclid
    captureAdParameters();

    trackMetaPixelEvent('PageView', {
      page_title: document.title,
      page_location: window.location.href,
      page_path: pathname
    });
  }, [pathname, searchParams]);

  return (
    <>
      {activePixelId ? (
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src={`https://www.facebook.com/tr?id=${activePixelId}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      ) : null}
    </>
  );
}
