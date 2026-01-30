import React from 'react';
import InstallBanner from './common/InstallBanner';
import CookieBanner from './common/CookieBanner';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-background transition-colors duration-200">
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
      <div className="min-h-screen bg-background transition-colors duration-200">
        {children}
      </div>
      <CookieBanner />
    </div>
  );
}
