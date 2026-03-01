-- 1. 用户角色与 Profiles
CREATE TYPE public.user_role AS ENUM ('user', 'admin');

CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users NOT NULL PRIMARY KEY,
  email text,
  role public.user_role DEFAULT 'user'::public.user_role,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. 分类表
CREATE TABLE public.categories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  description text,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. 素材表
CREATE TABLE public.assets (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('png', 'lottie')),
  url text NOT NULL,
  size bigint, -- 文件大小 (bytes)
  metadata jsonb DEFAULT '{}'::jsonb, -- 包含 width, height, lottie_version 等
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  uploader_id uuid REFERENCES public.profiles(id),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. 标签表
CREATE TABLE public.tags (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. 素材-标签 关联表
CREATE TABLE public.asset_tags (
  asset_id uuid REFERENCES public.assets(id) ON DELETE CASCADE,
  tag_id uuid REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (asset_id, tag_id)
);

-- 6. 同步 Auth User 到 Profiles
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count int;
BEGIN
  SELECT COUNT(*) INTO user_count FROM profiles;
  INSERT INTO public.profiles (id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    CASE WHEN user_count = 0 THEN 'admin'::public.user_role ELSE 'user'::public.user_role END
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL)
  EXECUTE FUNCTION handle_new_user();

-- 7. Admin 权限辅助函数
CREATE OR REPLACE FUNCTION is_admin(uid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = uid AND p.role = 'admin'::user_role
  );
$$;

-- 8. RLS 策略
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_tags ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Admins have full access to profiles" ON profiles FOR ALL TO authenticated USING (is_admin(auth.uid()));
CREATE POLICY "Users can view their own profile" ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);

-- Categories Policies
CREATE POLICY "Anyone authenticated can view categories" ON categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage categories" ON categories FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Assets Policies
CREATE POLICY "Anyone authenticated can view assets" ON assets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can upload assets" ON assets FOR INSERT TO authenticated WITH CHECK (auth.uid() = uploader_id);
CREATE POLICY "Uploader or admin can manage assets" ON assets FOR UPDATE TO authenticated USING (auth.uid() = uploader_id OR is_admin(auth.uid()));
CREATE POLICY "Uploader or admin can delete assets" ON assets FOR DELETE TO authenticated USING (auth.uid() = uploader_id OR is_admin(auth.uid()));

-- Tags Policies
CREATE POLICY "Anyone authenticated can view tags" ON tags FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone authenticated can insert tags" ON tags FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admins can manage tags" ON tags FOR ALL TO authenticated USING (is_admin(auth.uid()));

-- Asset_Tags Policies
CREATE POLICY "Anyone authenticated can view asset_tags" ON asset_tags FOR SELECT TO authenticated USING (true);
CREATE POLICY "Uploader or admin can manage asset_tags_insert" ON asset_tags FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM assets a WHERE a.id = asset_id AND (a.uploader_id = auth.uid() OR is_admin(auth.uid()))));
CREATE POLICY "Uploader or admin can manage asset_tags_delete" ON asset_tags FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM assets a WHERE a.id = asset_id AND (a.uploader_id = auth.uid() OR is_admin(auth.uid()))));

-- 9. Storage Buckets (通过 SQL 创建)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('assets', 'assets', true, 10485760, ARRAY['image/png', 'application/json'])
ON CONFLICT (id) DO NOTHING;

-- Storage Policies
-- 注意: storage.objects 上的 RLS 通常需要谨慎处理
CREATE POLICY "Assets Public View" ON storage.objects FOR SELECT TO public USING (bucket_id = 'assets');
CREATE POLICY "Assets Authenticated Upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'assets');
CREATE POLICY "Assets Delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'assets' AND (is_admin(auth.uid()) OR owner = auth.uid()));
