import postgres from "postgres";
const sql = postgres("postgres://postgres:postgres@127.0.0.1:5433/postgres", { prepare: false, onnotice: () => {} });
console.log((await sql.unsafe(process.argv[2])).map((r) => JSON.stringify(r)).join("\n"));
await sql.end();
