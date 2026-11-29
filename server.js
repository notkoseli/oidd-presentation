// Zero-dependency poll server. Run with: node server.js
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "";
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data", "responses.json");
const PUBLIC_DIR = path.join(__dirname, "public");

const ITEMS = ["dishes", "shock", "paint"];
// Used for Sides B & C until Side A has at least one response.
const DEFAULT_VALUES = { dishes: 50, shock: 20, paint: 200 };

function load() {
  for (const file of [DATA_FILE, path.join(os.tmpdir(), "poll-responses.json")]) {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {}
  }
  return [];
}
let responses = load();

// Where responses are actually being written. If DATA_FILE can't be written
// (read-only disk on some hosts), fall back to the system temp folder.
let saveTarget = DATA_FILE;
const FALLBACK_FILE = path.join(os.tmpdir(), "poll-responses.json");

function writeTo(file) {
  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(responses, null, 2));
  fs.renameSync(tmp, file);
}

// Saving never fails a request: answers are always kept in memory, and
// a disk problem is logged instead of shown to participants.
function save() {
  try {
    writeTo(saveTarget);
  } catch (e) {
    if (saveTarget !== FALLBACK_FILE) {
      console.warn(`Can't write ${saveTarget} (${e.code || e.message}); saving to ${FALLBACK_FILE} instead.`);
      saveTarget = FALLBACK_FILE;
      return save();
    }
    console.error(`Can't save responses to disk (${e.code || e.message}). They are kept in memory only.`);
  }
}

function sideAAverages() {
  const a = responses.filter((r) => r.side === "A");
  const out = {};
  for (const k of ITEMS) {
    const vals = a.map((r) => r.answers[k]).filter((v) => Number.isFinite(v));
    out[k] = vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : DEFAULT_VALUES[k];
  }
  return { values: out, basedOn: a.length };
}

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 1e5) reject(new Error("too large"));
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch (e) {
        reject(e);
      }
    });
  });
}

function validNumber(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e7;
}

function toCsv() {
  const cols = ["id", "side", "submittedAt", ...ITEMS.flatMap((k) => [k, `cash_${k}`, `cashAmount_${k}`]), "order"];
  const rows = responses.map((r) =>
    [
      r.id,
      r.side,
      r.submittedAt,
      ...ITEMS.flatMap((k) => [r.answers[k] ?? "", r.answers[`cash_${k}`] ?? "", r.cashAmounts?.[k] ?? ""]),
      (r.order || []).join(" | "),
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
  );
  return [cols.join(","), ...rows].join("\n");
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function serveStatic(req, res, urlPath) {
  if (urlPath === "/") urlPath = "/index.html";
  const file = path.normalize(path.join(PUBLIC_DIR, urlPath));
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 403, "Forbidden", "text/plain");
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, "Not found", "text/plain");
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname;

  try {
    if (p === "/api/config" && req.method === "GET") {
      const counts = { A: 0, B: 0, C: 0 };
      responses.forEach((r) => counts[r.side]++);
      return send(res, 200, { averages: sideAAverages(), counts });
    }

    if (p === "/api/responses" && req.method === "GET") {
      return send(res, 200, { responses, averages: sideAAverages() });
    }

    if (p === "/api/responses" && req.method === "POST") {
      const body = await readBody(req);
      const side = body.side;
      if (!["A", "B", "C"].includes(side)) return send(res, 400, { error: "Invalid side" });
      const needed = side === "A" ? ITEMS : [...ITEMS, ...ITEMS.map((k) => `cash_${k}`)];
      const answers = {};
      for (const k of needed) {
        const v = body.answers?.[k];
        if (!validNumber(v)) return send(res, 400, { error: `Invalid answer for ${k}` });
        answers[k] = v;
      }
      const entry = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        side,
        submittedAt: new Date().toISOString(),
        answers,
      };
      if (side !== "A") {
        // Record the dollar amounts this participant actually saw.
        const shown = body.cashAmounts || {};
        entry.cashAmounts = {};
        for (const k of ITEMS) entry.cashAmounts[k] = validNumber(shown[k]) ? shown[k] : sideAAverages().values[k];
        entry.order = Array.isArray(body.order) ? body.order.slice(0, 6).map(String) : [];
      }
      responses.push(entry);
      save();
      return send(res, 201, { ok: true, id: entry.id });
    }

    if (p === "/api/export.csv" && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="poll-responses.csv"',
      });
      return res.end(toCsv());
    }

    if (p === "/api/reset" && req.method === "POST") {
      if (!ADMIN_KEY || req.headers["x-admin-key"] !== ADMIN_KEY) return send(res, 403, { error: "Wrong admin key" });
      responses = [];
      save();
      return send(res, 200, { ok: true });
    }

    if (p.startsWith("/api/")) return send(res, 404, { error: "Not found" });
    return serveStatic(req, res, decodeURIComponent(p));
  } catch (e) {
    console.error(e);
    return send(res, 400, { error: "Bad request: " + e.message });
  }
});

server.listen(PORT, () => console.log(`Poll running at http://localhost:${PORT}`));
