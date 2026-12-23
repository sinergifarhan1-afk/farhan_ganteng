-- Email opsional di profil pelanggan (/akun → Profil Saya → Edit profil).
alter table customers add column if not exists email text not null default '';
