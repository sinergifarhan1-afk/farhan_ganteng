-- Semua pengaturan kini per toko. Salin nilai reglowindonesia.com sebagai awal untuk toko lain
-- (kecuali identitas toko, sesi live, dan produk yang di-pin), lalu tiap toko mengubahnya sendiri.
insert into settings (key, value, updated_at)
select s.key || '@' || t.id, s.value, now()
  from settings s
  cross join (values ('ceritacantikku'), ('mybeautyspace')) t(id)
 where position('@' in s.key) = 0
   and s.key not in ('store_name','store_logo','store_cover','store_rating','store_followers','store_videos','store_stats',
                     'chat_url','live_url','live_video','live_brands','live_source','yt_channel','badge_all','accent',
                     'banners','trust_badges','membership_enabled','membership_title','membership_text','membership_url',
                     'live_session','live_pinned')
on conflict (key) do nothing;
