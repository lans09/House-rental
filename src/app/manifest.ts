import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MyRentNest — Verified Nigerian Residential Rentals',
    short_name: 'MyRentNest',
    description: 'Verified residential rentals at locked owner rates with zero inspection fees across Nigeria.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FBFAF7',
    theme_color: '#0F3D2E',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/images/myrentnest-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/images/myrentnest-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
