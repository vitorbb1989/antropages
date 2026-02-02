import React, { ReactNode } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';

import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
  noNavbar?: boolean;
  noFooter?: boolean;
}

const Layout: React.FC<LayoutProps> = ({
  children,
  title = 'Editor Platform - Transforme HTML em Editor Visual',
  description = 'Plataforma completa para criar editores visuais a partir de qualquer HTML. Detecção automática de frameworks, edição em tempo real e deploy instantâneo.',
  noNavbar = false,
  noFooter = false,
}) => {
  const router = useRouter();

  // Don't show navbar/footer on auth pages
  const isAuthPage = router.pathname.startsWith('/auth');
  const isEditorPage = router.pathname.startsWith('/editor');

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />

        {/* Open Graph */}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`https://editor-platform.com${router.asPath}`} />
        <meta property="og:image" content="/og-image.png" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content="/og-image.png" />

        {/* Additional Meta */}
        <meta name="robots" content="index, follow" />
        <meta name="author" content="Editor Platform" />
        <link rel="canonical" href={`https://editor-platform.com${router.asPath}`} />

        {/* Preconnect to external resources */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />

        {/* PWA */}
        <meta name="theme-color" content="#3b82f6" />
        <link rel="manifest" href="/manifest.json" />
      </Head>

      <div className="min-h-screen flex flex-col">
        {/* Navbar */}
        {!noNavbar && !isAuthPage && (
          <Navbar />
        )}

        {/* Main Content */}
        <main className={`flex-grow ${isEditorPage ? '' : 'pt-0'}`}>
          {children}
        </main>

        {/* Footer */}
        {!noFooter && !isAuthPage && !isEditorPage && (
          <Footer />
        )}
      </div>
    </>
  );
};

export default Layout;