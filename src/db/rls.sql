-- Aktifkan Row Level Security (RLS) pada semua tabel user di Supabase
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE short_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reserved_slugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Policies: users
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Policies: pages
CREATE POLICY "Published pages are public" ON pages
  FOR SELECT USING (is_published = true OR auth.uid() = user_id);
CREATE POLICY "Users can manage own pages" ON pages
  FOR ALL USING (auth.uid() = user_id);

-- Policies: page_links
CREATE POLICY "Active links on published pages are public" ON page_links
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM pages
      WHERE pages.id = page_links.page_id
        AND (pages.is_published = true OR pages.user_id = auth.uid())
    )
  );
CREATE POLICY "Users can manage own page links" ON page_links
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM pages
      WHERE pages.id = page_links.page_id AND pages.user_id = auth.uid()
    )
  );

-- Policies: short_links
CREATE POLICY "Users can manage own short links" ON short_links
  FOR ALL USING (auth.uid() = user_id);

-- Policies: themes & reserved_slugs (read-only for authenticated/public)
CREATE POLICY "Themes are readable by everyone" ON themes
  FOR SELECT USING (true);
CREATE POLICY "Reserved slugs are readable by everyone" ON reserved_slugs
  FOR SELECT USING (true);

-- Policies: reports (anyone can submit)
CREATE POLICY "Anyone can submit abuse report" ON reports
  FOR INSERT WITH CHECK (true);

-- Storage bucket untuk avatar
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Avatar images are publicly accessible" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their own avatar" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own avatar" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
  );
