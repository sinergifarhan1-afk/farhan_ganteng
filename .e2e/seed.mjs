import postgres from "postgres";
const sql = postgres("postgres://postgres:postgres@127.0.0.1:5433/postgres", { prepare: false });
await sql`insert into meta_pixels (key, pixel_id, token, test_code) values ('uji', '111222333', 'TOKMETA', '') on conflict (key) do nothing`;
await sql.unsafe(`create table if not exists tiktok_pixels (key text primary key, pixel_code text not null, token text not null default '', test_code text not null default '', store_id text not null default 'reglow', created_at timestamptz not null default now())`);
await sql`insert into tiktok_pixels (key, pixel_code, token) values ('tt', 'CTEST0001', 'TOKTT') on conflict (key) do nothing`;
console.log(await sql`select slug from products where status='publish' limit 3`);
await sql.end();
