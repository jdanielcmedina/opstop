import React from 'react';
import InstallBanner from '@/components/common/InstallBanner';
import CookieBanner from '@/components/common/CookieBanner';

export default function Layout({ children }) {
  return (
    <div className="app-shell min-h-[100dvh] bg-background relative">
      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <InstallBanner />
      {children}
      <CookieBanner />
    </div>
  );
}
