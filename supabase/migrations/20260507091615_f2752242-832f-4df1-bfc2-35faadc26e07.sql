
-- 1. Replace handle_new_user: no more hardcoded admin email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

-- Make sure the trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Lock down has_role: revoke from authenticated/anon (callable only via RLS / definer functions)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;

-- 3. admin_settings table for passkey hash
CREATE TABLE IF NOT EXISTS public.admin_settings (
  user_id uuid PRIMARY KEY,
  passkey_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view own settings" ON public.admin_settings
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'::app_role) AND auth.uid() = user_id);
CREATE POLICY "Admins update own settings" ON public.admin_settings
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::app_role) AND auth.uid() = user_id);
CREATE POLICY "Admins insert own settings" ON public.admin_settings
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) AND auth.uid() = user_id);

CREATE TRIGGER touch_admin_settings BEFORE UPDATE ON public.admin_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 4. Storage bucket for generated images
INSERT INTO storage.buckets (id, name, public)
VALUES ('generated-images', 'generated-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read generated images" ON storage.objects
  FOR SELECT USING (bucket_id = 'generated-images');
CREATE POLICY "Users upload own generated images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'generated-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Users delete own generated images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'generated-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 5. Shopify connection storage (used in next iteration)
CREATE TABLE IF NOT EXISTS public.shopify_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  shop_domain text NOT NULL,
  access_token text NOT NULL,
  scope text,
  connected_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.shopify_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users CRUD own shopify connection" ON public.shopify_connections
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins view shopify connections" ON public.shopify_connections
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER touch_shopify_connections BEFORE UPDATE ON public.shopify_connections
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
