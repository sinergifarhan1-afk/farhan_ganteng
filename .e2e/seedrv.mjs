import postgres from "postgres";
const sql = postgres("postgres://postgres:postgres@127.0.0.1:5433/postgres", { prepare: false, onnotice: () => {} });
const prods = await sql`select p.id, p.slug from products p where p.status='publish' and p.price > 0 order by p.id limit 2`;
const imgs = (await sql`select path from product_images limit 6`).map((r) => r.path);
const texts = [
  "Daya Serap:cepat meresap, lembut banget\nAroma:Tidak ad aroma, soft banget\nKualitas:semoga oke ya\n\nBismillah\nSemoga cocok,,\nSkrng skin barrier aq bner2 kusam banget terus wajah jerawat berutusan, flek hitam, semoga serangkaian reglow skin barrier, acne, perfect glowing and whitening bisa membantu",
  "Tekstur:Lembut dan nyaman saat dipakai\nPenyerapan:Cepat menyerap di kulit\n\nBarang datang dengan selamat, wajah jadi cerah dan tidak lengket",
  "Pengiriman cepat, packing aman. Original. Kulit terasa lembab",
  "Wanginya harum, cocok di kulitku",
  "kurang cocok di aku",
];
let n = 0;
for (const p of prods) for (let i = 0; i < 14; i++) {
  const t = texts[i % texts.length];
  const ph = i % 3 === 2 ? [] : imgs.slice(0, 1 + (i % 6));
  await sql`insert into reviews (product_id, name, rating, text, photos, reviewed_at) values (${p.id}, ${"w******" + i}, ${i % 5 === 4 ? 3 : 5}, ${t}, ${ph}, ${new Date(Date.UTC(2025, i % 12, 1 + i))})`;
  n++;
}
console.log("seeded", n, prods.map((p) => p.slug).join(","), "imgs", imgs.length);
await sql.end();
