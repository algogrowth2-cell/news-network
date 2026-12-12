import type { Metadata } from 'next';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import RouteProgress from '@/components/RouteProgress';
import { AuthProvider } from '@/context/AuthContext';
import AutoFooter from '@/components/AutoFooter';

export const metadata: Metadata = {
  title: 'Golden Pearl News',
  description: 'Golden Pearl News — Discover The Truth, Discover The World',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Reader dark-mode: saved choice ko paint se pehle lagao taaki flash na ho */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=new URLSearchParams(location.search).get('theme');if(t==='dark'||t==='light'){try{localStorage.setItem('gpn_theme',t);}catch(e){}}if(localStorage.getItem('gpn_theme')==='dark')document.documentElement.classList.add('dark');}catch(e){}",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* News/data aur image jaldi aayein — pehle se connection (sirf speed, security neutral) */}
        <link rel="preconnect" href="https://firestore.googleapis.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://firestore.googleapis.com" />
        <link rel="preconnect" href="https://lh3.googleusercontent.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <RouteProgress />
        <AuthProvider>
          {children}
          <AutoFooter />
        </AuthProvider>
        <Analytics />
      {/* Vercel Analytics — visitors/pages ka data Vercel dashboard me (free, site par bojh nahi) */}
        <GoogleAnalytics />
      {/* Google Analytics (GA4) — detailed per-user journey, Analytics dashboard me */}
      </body>
    </html>
  );
}