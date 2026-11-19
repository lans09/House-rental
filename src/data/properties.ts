export interface PropertyDetail {
  id: string;
  title: string;
  slug: string;
  property_type: 'duplex' | 'flat_apartment' | 'detached_mansion' | 'land';
  listing_type: 'rent' | 'sale';
  bedrooms: number;
  bathrooms: number;
  toilets: number;
  parking_spaces: number;
  unit_info?: string;
  size_sqm?: number;
  state: string;
  lga: string;
  area: string;
  street_address: string;
  landmark: string;
  rent_price: number; // For rent: annual rent; for sale: outright sale price
  service_charge?: number;
  caution_fee?: number;
  legal_fee_pct?: number;
  agency_fee_pct?: number;
  total_upfront_estimate?: number;
  is_verified: boolean;
  is_featured: boolean;
  description: string;
  amenities: string[];
  legal_documents?: string[];
  images: string[];
  owner: {
    name: string;
    capacity?: string;
    is_verified: boolean;
    phone_masked: string;
    whatsapp_phone: string;
  };
}

export const ALL_PROPERTIES: PropertyDetail[] = [
  {
    id: 'prop-owerri-01',
    title: 'Executive 4-Bedroom Serviced Duplex',
    slug: 'executive-4-bed-duplex-new-owerri',
    property_type: 'duplex',
    listing_type: 'rent',
    bedrooms: 4,
    bathrooms: 4,
    toilets: 5,
    parking_spaces: 3,
    size_sqm: 380,
    state: 'Imo',
    lga: 'Owerri Municipal',
    area: 'New Owerri',
    street_address: 'Area E, World Bank Housing Estate, New Owerri',
    landmark: 'Near Concorde Hotel & Port Harcourt Road junction',
    rent_price: 4500000,
    service_charge: 600000,
    caution_fee: 350000,
    legal_fee_pct: 10,
    agency_fee_pct: 10,
    total_upfront_estimate: 6350000,
    is_verified: true,
    is_featured: true,
    description: `Immaculate 4-bedroom serviced duplex located within the quiet, upscale residential corridor of New Owerri.

Property Highlights:
- Serviced estate with clean paved access roads and street lamps.
- Spacious master bedroom with private walk-out balcony and jacuzzi.
- 24/7 solar backup system, industrial borehole, and central water heating.
- Document-verified direct mandate from the family estate owner.`,
    amenities: [
      'Solar Backup System Installed',
      'Steady Industrial Borehole Supply',
      'Prepaid Metering System',
      'Jacuzzi & Contemporary Showers',
      'Serviced Compound Cleaning & Refuse',
      'Gated Community with 24-hr Vigilante',
      'Ample Compound Parking for 3 Cars',
    ],
    legal_documents: [
      'Direct Landlord Mandate Agreement',
      'Verified Family Estate Title',
    ],
    images: [
      '/images/owerri-new-duplex.jpg',
      '/images/owerri-luxury-duplex.jpg',
      '/images/hero-eastern-nigerian-mansion.jpg',
      '/images/asaba-gateway-duplex.jpg',
    ],
    owner: {
      name: 'Barrister Nnamdi Okereke & Co.',
      capacity: 'Direct Property Owner',
      is_verified: true,
      phone_masked: '+234 806 ••• ••92',
      whatsapp_phone: '2348030000000',
    },
  },
];

export function getPropertyBySlug(slug: string): PropertyDetail | undefined {
  return ALL_PROPERTIES.find((p) => p.slug === slug);
}
