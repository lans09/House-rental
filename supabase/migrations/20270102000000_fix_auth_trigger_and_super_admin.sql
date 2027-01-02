-- =============================================================================
-- Fix Supabase Auth GoTrue scan errors (NULL tokens on seeded auth.users rows)
-- and harden public.handle_new_user() trigger with explicit search_path + safe enum cast
-- =============================================================================

-- 1. Repair NULL string columns on seeded auth.users rows (prevents GoTrue 500 errors)
UPDATE auth.users
SET
  confirmation_token = COALESCE(confirmation_token, ''),
  recovery_token = COALESCE(recovery_token, ''),
  email_change = COALESCE(email_change, ''),
  email_change_token_new = COALESCE(email_change_token_new, '')
WHERE
  confirmation_token IS NULL
  OR recovery_token IS NULL
  OR email_change IS NULL
  OR email_change_token_new IS NULL;

-- 2. Harden handle_new_user() trigger with SET search_path = public & safe role mapping
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    raw_role TEXT := COALESCE(NEW.raw_user_meta_data->>'role', 'seeker');
    user_role_val public.user_role := 'seeker';
BEGIN
    IF raw_role IN ('seeker', 'landlord', 'agent', 'property_manager', 'moderator', 'super_admin') THEN
        user_role_val := raw_role::public.user_role;
    ELSIF raw_role = 'owner' THEN
        user_role_val := 'landlord'::public.user_role;
    ELSIF raw_role = 'admin' THEN
        user_role_val := 'super_admin'::public.user_role;
    END IF;

    INSERT INTO public.profiles (
        id,
        email,
        phone,
        first_name,
        last_name,
        business_name,
        cac_number,
        role,
        account_status
    ) VALUES (
        NEW.id,
        NEW.email,
        NEW.phone,
        COALESCE(NEW.raw_user_meta_data->>'first_name', NEW.raw_user_meta_data->>'firstName', ''),
        COALESCE(NEW.raw_user_meta_data->>'last_name', NEW.raw_user_meta_data->>'lastName', ''),
        COALESCE(NEW.raw_user_meta_data->>'business_name', NEW.raw_user_meta_data->>'businessName'),
        NEW.raw_user_meta_data->>'cac_number',
        user_role_val,
        'active'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.subscriptions (user_id, tier, active_listing_limit, featured_listing_quota)
    VALUES (NEW.id, 'free', 1, 0)
    ON CONFLICT DO NOTHING;

    RETURN NEW;
END;
$$;
