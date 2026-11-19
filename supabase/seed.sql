-- =============================================================================
-- HOUSEONE SEED DATA: EASTERN NIGERIAN LOCATIONS, AGENTS & VERIFIED PROPERTIES
-- =============================================================================
-- Focus: Eastern Nigeria (Enugu, Anambra, Imo, Abia, and Delta Asaba Gateway)
-- Compliant with HouseOne BRD v1.0 & Fee Engine Specifications
-- =============================================================================

-- 1. SEED EASTERN NIGERIAN LOCATIONS & ENCLAVES
INSERT INTO public.nigerian_locations (state, lga, area, popular_landmarks) VALUES
-- Enugu State (Coal City)
('Enugu', 'Enugu North', 'Independence Layout', ARRAY['Government House', 'Presidential Boulevard', 'Okpara Square', 'Hotel Presidential']),
('Enugu', 'Enugu North', 'Enugu GRA', ARRAY['Polo Park Mall', 'Enugu Golf Course', 'State High Court']),
('Enugu', 'Enugu North', 'New Haven', ARRAY['Chime Avenue', 'Roban Stores', 'Upper Chime']),
('Enugu', 'Enugu East', 'Trans-Ekulu', ARRAY['Damija Phase 1 & 2', 'Nowas Junction', 'Ekulu River Bridge']),
('Enugu', 'Enugu East', 'Abakpa Nike', ARRAY['Liberty Bus Stop', 'T-Junction', 'Nike Lake Resort']),
('Enugu', 'Enugu South', 'Achara Layout', ARRAY['Agbani Road', 'Topland Bus Stop', 'One Day Road']),
('Enugu', 'Nsukka', 'UNN Campus / University Road', ARRAY['UNN First Gate', 'Odenigbo', 'Peace Mass Transit Park']),

-- Anambra State (Commercial & Capital Hubs)
('Anambra', 'Onitsha North', 'GRA Onitsha', ARRAY['All Hallows Seminary', 'DMGS Onitsha', 'Bisi Emodi Way', 'Ridgeway Road']),
('Anambra', 'Onitsha North', 'Inland Town', ARRAY['Obi of Onitsha Palace', 'Ime Obi', 'Awka Road']),
('Anambra', 'Onitsha South', 'Fegge', ARRAY['Port Harcourt Road', 'Main Market Axis', 'Zik Avenue']),
('Anambra', 'Oyi', '3-3 Nkwelle Ezunaka', ARRAY['Federal Housing Estate', 'St. Charles Borromeo Hospital Axis', 'Trans-Nkisi Link']),
('Anambra', 'Idemili North', 'Ogidi / Nkpor', ARRAY['Building Materials Market', 'Tarzan Junction', 'Afor Nkpor']),
('Anambra', 'Awka South', 'Ngozika Housing Estate', ARRAY['Ngozika Phase 1 & 2', 'Rockland Estate', 'Executive Enclave']),
('Anambra', 'Awka South', 'Iyi-Agu Estate', ARRAY['Government House Awka', 'Ekwueme Square', 'Roban Stores Awka']),
('Anambra', 'Awka South', 'Ifite Awka', ARRAY['UNIZIK Perm Site First Gate', 'School Gate', 'Book Foundation']),
('Anambra', 'Nnewi North', 'Otolo / Nnewi Industrial', ARRAY['Innoson Vehicle Plant', 'Nnewi Motor Parts Market', 'Chicason Group']),

-- Imo State (Heartland)
('Imo', 'Owerri West', 'New Owerri', ARRAY['Area A-H Housing', 'Concorde Boulevard', 'Heroes Square', 'World Bank Estate']),
('Imo', 'Owerri Municipal', 'Ikenegbu Layout', ARRAY['Ikenegbu Extension', 'Tetlow Road', 'Wetheral Road']),
('Imo', 'Owerri Municipal', 'Works Layout', ARRAY['Federal University of Technology Guest House', 'IMSUTH Axis']),
('Imo', 'Owerri Municipal', 'Aladinma', ARRAY['Aladinma Shopping Mall', 'IMSU Back Gate', 'Federal Polytechnic']),
('Imo', 'Owerri North', 'Orji / Uratta', ARRAY['Orji Flyover', 'Owerri-Okigwe Expressway', 'Toronto Junction']),
('Imo', 'Orlu', 'Orlu Urban', ARRAY['Orlu Teaching Hospital', 'Banana Junction', 'International Market']),

-- Abia State (Enyimba City & Capital)
('Abia', 'Aba North', 'Aba GRA', ARRAY['Brass Junction', 'Abia State Polytechnic Axis', 'Faulks Road']),
('Abia', 'Aba North', 'Umungasi', ARRAY['Commercial Corridor', 'MCC Road', 'Union Bank Axis']),
('Abia', 'Aba South', 'Asa Road / Eziukwu', ARRAY['Ariaria International Market Gateway', 'Aba Sports Club']),
('Abia', 'Umuahia North', 'GRA Umuahia', ARRAY['Government House Umuahia', 'Okpara Auditorium', 'Bank Road']),

-- Delta State (East Niger Bridge Gateway)
('Delta', 'Oshimili South', 'Asaba GRA', ARRAY['Government House Asaba', 'Summit Road', 'Grand Hotel', 'Inter-Bau Roundabout']),
('Delta', 'Oshimili South', 'Cable Point / Waterfront', ARRAY['Niger Bridge Toll Plaza', 'River Niger Waterfront', 'Marine Road']);

-- 2. SEED VERIFIED NIGERIAN PROPERTY (Single Showcase Listing)
INSERT INTO public.properties (
    id,
    title,
    slug,
    description,
    property_type,
    listing_status,
    verification_status,
    is_verified,
    is_featured,
    state,
    lga,
    area,
    street_address,
    landmark,
    bedrooms,
    bathrooms,
    toilets,
    parking_spaces,
    size_sqm,
    is_serviced,
    is_furnished,
    rent_price,
    service_charge,
    caution_fee,
    legal_fee_pct,
    agency_fee_pct,
    total_upfront_estimate,
    cover_image_url,
    amenities
) VALUES
(
    '00000000-0000-0000-0000-000000000003',
    'Executive 4-Bedroom Serviced Duplex',
    'executive-4-bed-duplex-new-owerri',
    'Immaculate 4-bedroom serviced duplex located within the quiet, upscale residential corridor of New Owerri. Serviced estate with solar backup, industrial borehole, and document-verified direct mandate.',
    'duplex',
    'active',
    'approved',
    true,
    true,
    'Imo',
    'Owerri Municipal',
    'New Owerri',
    'Area E, World Bank Housing Estate, New Owerri',
    'Near Concorde Hotel & Port Harcourt Road junction',
    4,
    4,
    5,
    3,
    380,
    true,
    false,
    4500000,
    600000,
    350000,
    10.00,
    10.00,
    6350000,
    '/images/owerri-new-duplex.jpg',
    ARRAY['Solar Backup System Installed', 'Steady Industrial Borehole Supply', 'Prepaid Metering System', 'Jacuzzi & Contemporary Showers', 'Gated Community Security']
)
ON CONFLICT (slug) DO NOTHING;
