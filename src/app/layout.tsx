import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AuthProvider } from '@/context/AuthContext';
import { TenancyConciergeChat } from '@/components/TenancyConciergeChat';
import { NotificationToast } from '@/components/NotificationToast';

const sans = localFont({
  src: './fonts/plus-jakarta-sans-latin.woff2',
  variable: '--font-sans',
  display: 'swap',
  weight: '400 800',
});

// Warm, characterful display serif for headings
const serif = localFont({
  src: [
    {
      path: './fonts/fraunces-latin.woff2',
      weight: '400 700',
      style: 'normal',
    },
    {
      path: './fonts/fraunces-latin-italic.woff2',
      weight: '400 700',
      style: 'italic',
    },
  ],
  variable: '--font-serif',
  display: 'swap',
});

// Kept for inner pages that still use font-mono
const mono = localFont({
  src: [
    {
      path: './fonts/space-mono-400.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: './fonts/space-mono-700.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#0F3D2E',
};

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://myrentnest.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "MyRentNest — Verified Nigerian Residential Rentals at Locked Owner Rates",
    template: "%s | MyRentNest",
  },
  description:
    'Verified residential rentals across Enugu, Onitsha, Awka, Owerri, Aba, Asaba, Port Harcourt, Lagos, Abuja and more. Every listing document-verified with direct landlord mandate and locked owner pricing. ₦0 inspection fees.',
  keywords: [
    'MyRentNest',
    'Nigerian residential rentals',
    'verified apartments Nigeria',
    'Enugu houses for rent',
    'Onitsha duplexes',
    'Lagos rentals',
    'direct landlord mandate',
    'zero inspection fees',
    'Eastern Nigeria properties',
  ],
  authors: [{ name: 'MyRentNest Technologies Nigeria Ltd' }],
  creator: 'MyRentNest',
  publisher: 'MyRentNest',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'MyRentNest — Verified Nigerian Residential Rentals at Locked Owner Rates',
    description:
      'Direct landlord mandates, locked rates, and verified infrastructure. ₦0 viewing fees guaranteed across all verified homes.',
    url: siteUrl,
    siteName: 'MyRentNest',
    locale: 'en_NG',
    type: 'website',
    images: [
      {
        url: '/images/hero-eastern-nigerian-mansion.jpg',
        width: 1200,
        height: 630,
        alt: 'MyRentNest — Verified Nigerian Residential Rentals',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MyRentNest — Verified Nigerian Residential Rentals',
    description:
      'Verified residential rentals at locked owner rates with zero inspection fees across Nigeria.',
    images: ['/images/hero-eastern-nigerian-mansion.jpg'],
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
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body className="min-h-screen flex flex-col bg-paper text-ink font-sans antialiased selection:bg-amber-200 selection:text-ink">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <TenancyConciergeChat />
          <NotificationToast />
        </AuthProvider>
      </body>
    </html>
  );
}
