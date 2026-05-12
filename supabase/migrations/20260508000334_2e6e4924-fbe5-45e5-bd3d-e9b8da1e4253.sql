
-- Promote florenceamelia78 if already present
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role FROM auth.users WHERE lower(email) = 'florenceamelia78@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- Demote prior admin (keep the user, just remove admin role)
DELETE FROM public.user_roles
WHERE role = 'admin'
  AND user_id IN (SELECT id FROM auth.users WHERE lower(email) = 'salexorise@gmail.com');

-- Seed passkey hash for florence (sha256 of PRAISE-_-DROPMASTERY)
INSERT INTO public.admin_settings (user_id, passkey_hash, updated_at)
SELECT id, 'dcf07389cedcc3286fe94bc973142d38d0bca25c172136777a3c57ecca118c73', now()
FROM auth.users WHERE lower(email) = 'florenceamelia78@gmail.com'
ON CONFLICT (user_id) DO UPDATE SET passkey_hash = EXCLUDED.passkey_hash, updated_at = now();

-- Auto-promote on (re)signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));

  IF lower(NEW.email) = 'florenceamelia78@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
    INSERT INTO public.admin_settings (user_id, passkey_hash, updated_at)
    VALUES (NEW.id, 'dcf07389cedcc3286fe94bc973142d38d0bca25c172136777a3c57ecca118c73', now())
    ON CONFLICT (user_id) DO UPDATE SET passkey_hash = EXCLUDED.passkey_hash;
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

-- Add unique constraint so ON CONFLICT works
DO $$ BEGIN
  ALTER TABLE public.admin_settings ADD CONSTRAINT admin_settings_user_id_key UNIQUE (user_id);
EXCEPTION WHEN duplicate_object THEN NULL; WHEN duplicate_table THEN NULL; END $$;

-- Make sure trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
