import React from 'react';
import type { Metadata } from 'next';
import { Inter, Oxanium } from 'next/font/google';
import './globals.css';
import I18nProvider from '../components/I18nProvider';
import { colors } from '../lib/colors';
import { withBasePath } from '../lib/basePath';
import { AuthProvider } from '../context/AuthContext';
import { GameProvider } from '../context/GameContext';
import PWARegister from '../components/PWARegister';
import DisableConsole from '../components/DisableConsole';
import Analytics from '../components/Analytics';
import { WebVitals } from '../components/WebVitals';

const inter = Inter({ subsets: ['latin'] });
// matches the lettering on the cover art
const oxanium = Oxanium({ subsets: ['latin'], variable: '--font-oxanium' });

export const metadata: Metadata = {
  title: 'The Immigrants - Space Colonization',
  description:
    'An advanced event-driven incremental game about population movement and territory expansion.',
  manifest: withBasePath('/manifest.json'),
};

// move themeColor to viewport to satisfy newer Next.js requirements
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: colors.theme,
};

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  return (
    <html lang="en" className={oxanium.variable} suppressHydrationWarning>
      <head>
        {gaId && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}');
`,
              }}
            />
          </>
        )}
      </head>
      <body
        className={`${inter.className} min-h-screen bg-cinematic-bg text-slate-100 overflow-x-hidden`}
      >
        <I18nProvider>
          <AuthProvider>
            <GameProvider>
              <DisableConsole />
              <Analytics />
              <WebVitals />
              {children}
              <PWARegister />
            </GameProvider>
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
};

export default RootLayout;
