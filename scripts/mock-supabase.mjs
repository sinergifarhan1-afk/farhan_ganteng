// Tiruan kecil Supabase Auth + Storage untuk uji e2e lokal (bukan untuk produksi).
import http from "node:http";
const PORT = 54321;
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const user = { id: "00000000-0000-0000-0000-000000000001", aud: "authenticated", role: "authenticated", email: "admin@example.com", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
const token = () => `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, email: user.email, role: "authenticated", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600, session_id: "s1" })}.sig`;
const files = new Map();
http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const body = []; req.on("data", (c) => body.push(c));
  req.on("end", () => {
    const send = (code, obj, type = "application/json") => { res.writeHead(code, { "content-type": type, "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }); res.end(type === "application/json" ? JSON.stringify(obj) : obj); };
    if (req.method === "OPTIONS") return send(200, {});
    if (url.pathname === "/auth/v1/token") {
      const b = JSON.parse(Buffer.concat(body).toString() || "{}");
      if (url.searchParams.get("grant_type") === "password" && b.password !== "rahasia123") return send(400, { error: "invalid_grant", error_description: "Invalid login credentials", code: "invalid_credentials" });
      return send(200, { access_token: token(), token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "r1", user });
    }
    if (url.pathname === "/auth/v1/user") return send(200, user);
    if (url.pathname === "/auth/v1/logout") return send(204, "", "text/plain");
    let m = url.pathname.match(/^\/storage\/v1\/object\/public-media\/(.+)$/);
    if (m && req.method === "POST") { files.set(m[1], { type: req.headers["content-type"], data: Buffer.concat(body) }); return send(200, { Key: `public-media/${m[1]}` }); }
    m = url.pathname.match(/^\/storage\/v1\/object\/public\/public-media\/(.+)$/);
    if (m) { const f = files.get(decodeURIComponent(m[1])); if (!f) return send(404, { error: "not found" }); res.writeHead(200, { "content-type": f.type }); return res.end(f.data); }
    send(404, { error: "mock: " + url.pathname });
  });
}).listen(PORT, () => console.log("mock supabase :" + PORT));
