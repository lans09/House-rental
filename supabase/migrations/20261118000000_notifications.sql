-- Migration: Unified Multi-Channel Notifications & Granular Preferences
-- Date: 2026-11-18

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_email BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_whatsapp BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_viewings BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_listings BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_saved_alerts BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_leads BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_email TEXT NOT NULL,
  recipient_role TEXT NOT NULL DEFAULT 'all' CHECK (recipient_role IN ('seeker', 'owner', 'admin', 'all')),
  event_type TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('viewing', 'verification', 'listing', 'security', 'support', 'saved_match')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'important', 'urgent')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  href TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  meta JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_email
  ON public.notifications (lower(recipient_email), is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_role
  ON public.notifications (recipient_role, is_read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
  ON public.notifications
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR lower(recipient_email) = lower(coalesce((auth.jwt() ->> 'email'), ''))
  );

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
  ON public.notifications
  FOR UPDATE
  USING (
    auth.uid() = user_id
    OR lower(recipient_email) = lower(coalesce((auth.jwt() ->> 'email'), ''))
  );
