-- Akun iklan Meta untuk tiap campaign / ad set / ad (dibuat juga otomatis oleh lib/checkout/ad-names.ts).
alter table meta_ad_names add column if not exists account_id text;
alter table meta_ad_names add column if not exists account_name text;
