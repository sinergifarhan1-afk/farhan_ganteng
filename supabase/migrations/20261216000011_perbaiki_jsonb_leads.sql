-- Perbaiki data calon pembeli yang tersimpan sebagai string JSON (bukan array/objek) di server produksi.
-- Penyebab: parameter ::jsonb di postgres.js di-encode dua kali; kode sudah memakai ::text::jsonb.
update checkout_leads set items = (items #>> '{}')::jsonb where jsonb_typeof(items) = 'string';
update checkout_leads set utm   = (utm   #>> '{}')::jsonb where jsonb_typeof(utm)   = 'string';
