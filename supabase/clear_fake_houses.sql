-- Cleanup script: removes all seeded fake properties from Supabase except the single showcase listing.
-- Run this in Supabase Dashboard -> SQL Editor if your remote database already had previous seed rows.

DELETE FROM public.properties
WHERE slug <> 'executive-4-bed-duplex-new-owerri';
