// Bulk CSV importer (admin-scraper.js ke bulk code se bana)
const BLOCKED = ["facebook.com", "instagram.com", "whatsapp.com", "snapchat.com", "tiktok.com",
  "linkedin.com", "truecaller.com", "spokeo.com", "whitepages.com", "pipl.com",
  "mylife.com", "radaris.com", "beenverified.com", "intelius.com"];
const isBlocked = h => BLOCKED.some(b => h === b || h.endsWith("." + b));

const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const pid = n => encodeURIComponent(n).replace(/%/g, "_").slice(0, 150);
const direct = u => {
  u = (u || "").trim();
  const g = u.match(/drive\.google\.com\/file\/d\/([^/?]+)/) || u.match(/drive\.google\.com\/open\?id=([^&]+)/);
  if (g) return "https://drive.google.com/uc?export=view&id=" + g[1];
  if (/dropbox\.com/.test(u)) return u.replace(/www\.dropbox\.com/, "dl.dropboxusercontent.com").replace(/[?&]dl=0/, "");
  return u;
};
const extOf = u => { const m = u.split("?")[0].match(/\.(jpe?g|png|gif|webp|avif)$/i); return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg"; };
const nameOf = u => { try { return decodeURIComponent(new URL(u).pathname.split("/").pop() || "").replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim(); } catch (e) { return ""; } };
const isHttps = u => { try { return new URL(u).protocol === "https:"; } catch (e) { return false; } };

/* ---------- styles (injected once) ---------- */
function addCss() {
  if (document.getElementById("pk-css")) return;
  document.head.append(el("style", { id: "pk-css", textContent: `
.pk{background:#111;border:1px solid #333;border-radius:14px;padding:16px;margin:12px 0}
.pk h3{margin:0 0 4px}.pk p{margin:6px 0}
.pk .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0}
.pk .row>input[type=text],.pk .row>input:not([type]){flex:1;min-width:200px}
.pk .grid3{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pk .grid3 .wide{grid-column:1/-1}
@media(max-width:700px){.pk .grid3{grid-template-columns:1fr}}
.pk .st{min-height:1.4em;font-size:14px}.pk .st.ok{color:#7fd99a}.pk .st.bad{color:#ff8a8a}
.pk .hint{font-size:13px;opacity:.7}
.pk .tb{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center;position:sticky;top:0;z-index:3;background:#111;padding:8px 0;border-bottom:1px solid #333}
.pk .tb label{flex-direction:row!important;align-items:center;gap:6px!important;margin:0!important;font-size:13px}
.pk .tb input[type=number]{width:74px!important}.pk .tb input[type=text]{width:150px!important}
.pk .tb select{font:inherit;color:var(--ink);background:#1c1c1c;border:1px solid #444;border-radius:8px;padding:6px}
.pk .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--ts,150px),1fr));gap:10px;margin:12px 0}
.pk .tile{position:relative;border:2px solid #333;border-radius:10px;overflow:hidden;background:#1c1c1c;cursor:pointer;user-select:none}
.pk .tile img{display:block;width:100%;aspect-ratio:1;object-fit:cover;pointer-events:none}
.pk .tile.on{border-color:#8ab4f8;box-shadow:0 0 0 2px #8ab4f855}
.pk .tile.cover{border-color:#d9146a;box-shadow:0 0 0 2px #d9146a66}
.pk .tile .chk{position:absolute;top:6px;left:6px;width:22px;height:22px;border-radius:6px;background:#000a;border:2px solid #fff;display:grid;place-items:center;font-size:15px;color:#fff;line-height:1}
.pk .tile.on .chk{background:#8ab4f8;color:#111;border-color:#8ab4f8}
.pk .tile .dim{position:absolute;left:0;right:0;bottom:0;font-size:11px;background:#000b;color:#fff;padding:2px 6px;display:flex;justify-content:space-between;gap:6px}
.pk .tile .star,.pk .tile .big{position:absolute;top:6px;right:6px;width:26px;height:26px;padding:0;border-radius:50%;background:#000a;border:1px solid #fff8;color:#fff;font-size:14px;line-height:1;display:grid;place-items:center;text-decoration:none}
.pk .tile .big{right:38px}
.pk .tile.cover .star{background:#d9146a;border-color:#d9146a}
.pk .tile .have{position:absolute;top:34px;left:6px;font-size:10px;background:#3b8f62;color:#fff;border-radius:99px;padding:1px 7px}
.pk .live{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid #333}
.pk .live label{flex-direction:row!important;align-items:center;gap:8px!important;margin:0!important}
.pk .golive{font-size:17px;padding:12px 22px}
.pk-det{border:1px solid #444;border-radius:10px;padding:10px 14px;margin:14px 0}.pk-det>summary{cursor:pointer;font-weight:700}
.pk-prev{max-height:340px;overflow:auto;border:1px solid #333;border-radius:8px;margin:10px 0}
.pk-prev table{width:100%;border-collapse:collapse;font-size:14px}.pk-prev td,.pk-prev th{padding:5px 10px;border-bottom:1px solid #2a2a2a;text-align:left}
.pk-prev .run{color:#8ab4f8}.pk-prev .new{color:#7fd99a}.pk-prev .old{opacity:.6}.pk-prev .bad{color:#ff8a8a}
` }));
}

/* ---------- countries ---------- */
let CC = null;
function ccList() {
  if (CC) return CC;
  const d = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" }), o = [];
  for (let i = 65; i < 91; i++) for (let j = 65; j < 91; j++) {
    const c = String.fromCharCode(i, j), n = d.of(c);
    if (n && window.countryCode(c) === c && !/^(AC|CP|DG|EA|EZ|IC|QO|TA|X[A-JL-Z]|ZZ)$/.test(c)) o.push([c, n]);
  }
  return (CC = o.sort((a, b) => a[1].localeCompare(b[1])));
}
const ALIAS = { usa: "US", america: "US", "united states of america": "US", uae: "AE", uk: "GB", england: "GB", scotland: "GB",
  wales: "GB", "northern ireland": "GB", "great britain": "GB", russia: "RU", "south korea": "KR", "north korea": "KP", iran: "IR",
  vietnam: "VN", "czech republic": "CZ", turkey: "TR", "ivory coast": "CI", "democratic republic of the congo": "CD" };
const ccName = c => (ccList().find(x => x[0] === window.countryCode(c)) || ["", ""])[1];
// Strict: what the admin typed. "" = no flag, null = not recognised.
function ccFind(t) {
  t = (t || "").trim().toLowerCase(); if (!t) return "";
  const hit = ccList().find(([, n]) => n.toLowerCase() === t); if (hit) return hit[0];
  const c = ALIAS[t] || window.countryCode(/^[a-z]{2}$/.test(t) ? t : "");
  return ccList().some(x => x[0] === c) ? c : null;
}
// Loose: a label from Wikidata ("Republic of India", "Kingdom of Spain").
function ccGuess(label) {
  const t = (label || "").trim().toLowerCase(); if (!t) return "";
  const s = ccFind(t); if (s) return s;
  const h = ccList().find(([, n]) => { const x = n.toLowerCase(); return x.length > 3 && (t.includes(x) || (t.length > 3 && x.includes(t))); });
  return h ? h[0] : "";
}
function sharedDatalist() {
  let d = document.getElementById("pk-cc-list");
  if (!d) { d = el("datalist", { id: "pk-cc-list" }, ...ccList().map(([, n]) => el("option", { value: n }))); document.body.append(d); }
  return d.id;
}

/* ---------- Wikidata: country of a person ---------- */
async function wd(params) {
  const u = new URL("https://www.wikidata.org/w/api.php");
  Object.entries({ format: "json", origin: "*", ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u); if (!r.ok) throw new Error("Wikidata " + r.status); return r.json();
}
async function wdCountry(name) {
  const s = await wd({ action: "wbsearchentities", search: name, language: "en", type: "item", limit: "8" });
  const ids = (s.search || []).map(x => x.id); if (!ids.length) return "";
  const r = await wd({ action: "wbgetentities", ids: ids.join("|"), props: "claims|labels", languages: "en" });
  const people = ids.map(i => r.entities?.[i]).filter(e => e && (e.claims?.P31 || []).some(c => c.mainsnak?.datavalue?.value?.id === "Q5") && e.claims?.P27);
  const best = people.find(e => (e.labels?.en?.value || "").toLowerCase() === name.toLowerCase()) || people[0]; if (!best) return "";
  const cid = best.claims.P27[0].mainsnak?.datavalue?.value?.id; if (!cid) return "";
  const l = await wd({ action: "wbgetentities", ids: cid, props: "labels", languages: "en" });
  return l.entities?.[cid]?.labels?.en?.value || "";
}
// Fallback: the country name that appears most in the first part of the page.
function countryFromText(text) {
  const t = (text || "").slice(0, 5000).toLowerCase(); let best = "", n = 0;
  for (const [c, name] of ccList()) {
    if (name.length < 4) continue;
    const k = t.split(name.toLowerCase()).length - 1; if (k > n) { n = k; best = c; }
  }
  return best;
}

/* ---------- reading a page ---------- */
const PROXY = "https://r.jina.ai/";
function guessName(raw, pageUrl) {
  try {
    const u = new URL(pageUrl);
    if (/wikipedia\.org$/.test(u.hostname) && /^\/wiki\//.test(u.pathname))
      return decodeURIComponent(u.pathname.slice(6)).replace(/_/g, " ").replace(/\s*\(.*?\)\s*/g, " ").trim();
  } catch (e) { /* ignore */ }
  const title = (raw.match(/^Title:\s*(.+)$/m) || raw.match(/^#\s+(.+)$/m) || [])[1] || "";
  let t = title.split(/\s+[-|–—·•:]\s+|\s*\|\s*/)[0];
  t = t.replace(/\(.*?\)|\[.*?\]/g, " ").replace(/@\w+/g, " ")
    .replace(/\b(photos?|images?|pictures?|pics?|gallery|wallpapers?|hd|biography|bio|wiki|profile|age|height|net worth|movies|filmography)\b.*$/i, "")
    .replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim();
  return t.slice(0, 60);
}
function extractImages(raw, base) {
  const urls = new Set();
  const push = u => {
    u = (u || "").trim().replace(/&amp;/g, "&").replace(/[)\]>"'.,;]+$/, ""); if (!u) return;
    try { u = new URL(u, base).href; } catch (e) { return; }
    if (/^https:\/\//i.test(u) && !/\.(svg|ico)(\?|$)/i.test(u) && !/google\.com\/s2\/favicons/.test(u)) urls.add(direct(u));
  };
  for (const m of raw.matchAll(/!\[[^\]]*\]\(\s*<?(https?:\/\/[^)\s>]+)/g)) push(m[1]);
  for (const m of raw.matchAll(/<img[^>]+?(?:data-src|src)=["']([^"']+)["']/gi)) push(m[1]);
  for (const m of raw.matchAll(/https:\/\/[^\s"'<>()\[\]]+?\.(?:jpe?g|png|webp|gif|avif)(?:\?[^\s"'<>()\[\]]*)?/gi)) push(m[0]);
  return [...urls];
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const isUrlCell = x => /^https?:\/\//i.test(String(x || "").trim());
const IMG_EXT = /\.(jpe?g|png|gif|webp|avif)$/i;

function readLinkRows(rows) {
  const n = x => String(x ?? "").replace(/^'(?=[=+\-@])/, "").trim();
  if (!rows.length) return [];
  const head = rows[0].map(x => n(x).toLowerCase());
  const lc = head.findIndex(x => /^(link|links|url|urls|page|page link|page url|website|source)$/.test(x));
  const nc = head.findIndex(x => /^(name|names|person|naam|actor|actress|model)$/.test(x));
  const cc = head.findIndex(x => /^(country|nation|desh)$/.test(x));
  const header = !rows[0].some(isUrlCell) && (lc >= 0 || nc >= 0 || cc >= 0);
  const out = [];
  (header ? rows.slice(1) : rows).forEach(r => {
    const cells = r.map(n);
    const link = header && lc >= 0 ? cells[lc] : cells.find(isUrlCell) || "";
    if (!link) return;
    let name, country;
    if (header) { name = nc >= 0 ? cells[nc] : ""; country = cc >= 0 ? cells[cc] : ""; }
    else { const rest = cells.filter(c => c && !isUrlCell(c)); name = rest[0] || ""; country = rest[1] || ""; }
    out.push({ link, name: (name || "").replace(/,/g, " ").replace(/\s+/g, " ").trim(), country: country || "" });
  });
  return out;
}

// Load an image in the browser to learn its size; broken or tiny ones are dropped.
function probe(u) {
  return new Promise(ok => {
    const i = new Image(); i.referrerPolicy = "no-referrer";
    const t = setTimeout(() => { i.src = ""; ok(null); }, 10000);
    i.onload = () => { clearTimeout(t); ok([i.naturalWidth, i.naturalHeight]); };
    i.onerror = () => { clearTimeout(t); ok(null); };
    i.src = u;
  });
}
// Cheap filters that need no download: logos, icons, tracking pixels and "-150x150" thumbnails.
const JUNK_URL = /(sprite|favicon|logo|icon|avatar|blank|pixel|spacer|1x1|loading|placeholder|badge|banner-ad|emoji)/i;
function urlTooSmall(u, minW, minH) {
  const p = u.split("?")[0];
  if (JUNK_URL.test(p.split("/").pop() || "")) return true;
  const m = p.match(/[-_](\d{2,4})x(\d{2,4})\.(?:jpe?g|png|webp|gif|avif)$/i);
  return !!m && (+m[1] < minW || +m[2] < minH);
}

function mountBulk(ctx, opt) {
  const { F, db } = ctx;
  let rows = [], busy = false, stopped = false, started = false;
  const created = new Map();      // lower name -> profile made in this run (snapshot may lag)
  const locks = new Map();        // lower name -> promise chain: two links of one person never write at the same time
  const withLock = (key, fn) => { const run = (locks.get(key) || Promise.resolve()).then(fn); locks.set(key, run.catch(() => {})); return run; };

  /* --- shared speed helpers: one image-check queue for ALL rows, a cache, and a polite gate for the reader proxy --- */
  const dims = new Map(); let slots = 24; const waiters = [];
  const acquire = () => slots > 0 ? (slots--, Promise.resolve()) : new Promise(r => waiters.push(r));
  const release = () => { const w = waiters.shift(); if (w) w(); else slots++; };
  async function size(u) {
    if (dims.has(u)) return dims.get(u);
    await acquire();
    try { if (stopped) return null; const d = await probe(u); dims.set(u, d); return d; } finally { release(); }
  }
  async function goodImages(urls, minW, minH) {
    if (!minW && !minH) return urls;
    const res = await Promise.all(urls.map(async u => { const d = await size(u); return !!d && d[0] >= minW && d[1] >= minH; }));
    return urls.filter((_, i) => res[i]);
  }
  const wdCache = new Map();
  const countryOf = n => { const k = n.toLowerCase(); if (!wdCache.has(k)) wdCache.set(k, wdCountry(n).catch(() => "")); return wdCache.get(k); };
  let gate = 0, coolUntil = 0;

  /* --- controls --- */
  const file = el("input", { type: "file", accept: ".csv,.txt,.tsv,.xlsx,.xls,text/csv,text/plain" });
  const paste = el("textarea", { rows: 3, placeholder: "…or paste links here, one per line. Optional: link, name, country (comma separated)" });
  const pasteBtn = el("button", { type: "button", textContent: "Read pasted links" });
  const minW = el("input", { type: "number", value: 150, min: 0 }), minH = el("input", { type: "number", value: 150, min: 0 });
  const maxPer = el("input", { type: "number", value: 300, min: 1, max: 450 });
  const par = el("select", {}, ...[1, 2, 3, 4, 5, 6].map(n => el("option", { value: n, textContent: n + (n === 3 ? " (recommended)" : ""), selected: n === 3 })));
  const rights = el("input", { type: "checkbox" });
  const prev = el("div"), msg = el("p", { className: "st", role: "status" });
  const bar = el("progress", { value: 0, max: 1, hidden: true, style: "width:100%" });
  const go = el("button", { className: "go golive", type: "button", textContent: "Start bulk import", hidden: true });
  const stop = el("button", { type: "button", textContent: "Stop", hidden: true });
  const retry = el("button", { type: "button", textContent: "Retry failed", hidden: true });
  const report = el("button", { type: "button", textContent: "Download report (CSV)", hidden: true });
  const sample = el("button", { type: "button", textContent: "Download sample CSV", onclick: () => {
    const a = el("a", { href: URL.createObjectURL(new Blob(["\uFEFFlink,name,country\r\nhttps://example.com/ananya-sharma-photos,Ananya Sharma,India\r\nhttps://example.com/riya-kapoor,,\r\n"], { type: "text/csv" })), download: "bulk-links-sample.csv" });
    document.body.append(a); a.click(); a.remove(); } });
  const say = (t, cls = "") => { msg.textContent = t; msg.className = "st " + cls; };

  const wrap = el("details", { className: "pk-det", open: true },
    el("summary", { textContent: "Bulk add from CSV (many page links at once)" }),
    el("p", { className: "hint", textContent: "Upload a CSV / Excel file (or paste links) with page links: column “link”, optional columns “name” and “country”. Several links are processed at the same time. For every link the good photos are selected automatically (tiny, broken and logo images are skipped). A profile is created with the person's name (from the “name” column, or found on the page). If the profile already exists, new photos are added to it. Already-added photos are never repeated. Drag & drop a file anywhere on this box." }),
    el("p", {}, sample),
    el("label", {}, "CSV file (.csv, .txt, .xlsx)", file),
    el("label", {}, "Paste links", paste), el("p", {}, pasteBtn),
    el("div", { className: "row" }, el("label", {}, "Min width ", minW), el("label", {}, "Min height ", minH),
      el("label", {}, "Max photos per link ", maxPer), el("label", {}, "Links at the same time ", par)),
    prev, bar,
    el("div", { className: "live" }, el("label", {}, rights, "These images are public and I have the right to show them"), go, stop, retry, report), msg);

  /* --- rows + preview table --- */
  const cells = [];
  const checkRow = r => {
    let u; try { u = new URL(direct(r.link)); } catch (e) { return "Invalid link"; }
    if (u.protocol !== "https:") return "Only https links are allowed";
    if (isBlocked(u.hostname.replace(/^www\./, ""))) return "Blocked site type (social / people-search)";
    return "";
  };
  const LABEL = { wait: "Waiting", run: "Working…", ok: "", skip: "", fail: "", stop: "Stopped" };
  const CLS = { wait: "old", run: "run", ok: "new", skip: "old", fail: "bad", stop: "old" };
  function mark(i, st, note) {
    const r = rows[i]; r.st = st; r.note = note || LABEL[st];
    if (cells[i]) { cells[i].textContent = r.note; cells[i].className = CLS[st]; }
  }
  const count = st => rows.filter(r => r.st === st).length;
  function buttons() {
    const w = count("wait") + count("stop"), f = count("fail");
    go.hidden = !w || busy; go.textContent = (started ? "Continue (" : "Start bulk import (") + w + " link" + (w === 1 ? "" : "s") + ")";
    retry.hidden = !f || busy; retry.textContent = "Retry failed (" + f + ")";
    report.hidden = !rows.length;
  }
  function show() {
    cells.length = 0;
    prev.replaceChildren(el("div", { className: "pk-prev" }, el("table", {},
      el("tr", {}, el("th", { textContent: "#" }), el("th", { textContent: "Link" }), el("th", { textContent: "Name" }), el("th", { textContent: "Result" })),
      ...rows.map((r, i) => { const c = el("td", { className: CLS[r.st], textContent: r.note }); cells.push(c);
        return el("tr", {}, el("td", { textContent: i + 1 }), el("td", { textContent: r.link.length > 60 ? r.link.slice(0, 57) + "…" : r.link, title: r.link }), el("td", { textContent: r.name || "(auto)" }), c); }))));
    bar.hidden = true; buttons();
  }
  function setRows(list, from) {
    list = share(list, opt.n);
    const seen = new Set(); let dup = 0; rows = []; started = false;
    for (const r of list) {
      const k = direct(r.link).toLowerCase() + "|" + r.name.toLowerCase();
      if (seen.has(k)) { dup++; continue; } seen.add(k);
      if (rows.length >= 1000) break;
      const e = checkRow(r);
      rows.push({ ...r, st: e ? "fail" : "wait", note: e || "Waiting" });
    }
    show();
    if (!rows.length) return say("Is web ke hisse mein koi link nahi (ya file mein “link” column nahi hai).", "bad");
    const bad = count("fail");
    say(rows.length + " link(s) read from " + from + (dup ? " · " + dup + " duplicate(s) removed" : "") + (bad ? " · " + bad + " invalid/blocked" : "") + ". Tick the box and press Start.", "ok");
  }

  async function readFile(f) {
    if (!f || busy) return;
    try {
      let data;
      if (/\.xlsx?$/i.test(f.name)) { const X = await loadXlsx(), wb = X.read(await f.arrayBuffer(), { type: "array" }); data = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, blankrows: false }); }
      else data = parseDelimited(await f.text());
      setRows(readLinkRows(data), f.name);
    } catch (e) { say("Could not read the file: " + (e.message || e), "bad"); }
  }
  file.onchange = () => { const f = file.files[0]; file.value = ""; readFile(f); };
  pasteBtn.onclick = () => { if (busy) return; setRows(readLinkRows(parseDelimited(paste.value)), "pasted text"); };
  wrap.addEventListener("dragover", e => e.preventDefault());
  wrap.addEventListener("drop", e => { const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); e.stopPropagation(); readFile(f); });

  /* --- reading a page: global gate + shared cool-down on 429 --- */
  async function readPage(href) {
    const proxy = PROXY, key = opt.key();
    for (let a = 0; a < 4; a++) {
      const now = Date.now(), at = Math.max(now, gate, coolUntil); gate = at + (opt.key() ? 800 : 16000); // bina key: 20/min, 5 web mein bata hua
      if (at > now) await sleep(at - now);
      let r;
      try { r = await fetch(proxy + href, { headers: { Accept: "text/plain", ...(key ? { Authorization: "Bearer " + key } : {}) } }); }
      catch (e) { if (a === 3) throw new Error("Network error while reading the page"); await sleep(1500 * (a + 1)); continue; }
      if (r.status === 429) { coolUntil = Date.now() + ((+r.headers.get("retry-after") || 0) * 1000 || 6000 * (a + 1)); continue; }
      if (r.status >= 500 && a < 3) { await sleep(1500 * (a + 1)); continue; }
      if (!r.ok) throw new Error("Could not read the page (" + r.status + ")");
      return r.text();
    }
    throw new Error("Too many requests (429). Use “Retry failed” in a minute.");
  }

  function findProfile(name) {
    const low = name.toLowerCase();
    const c = created.get(low); if (c) return { name: c.name, country: c.country, cover: c.cover, urls: c.urls, hasDoc: true };
    let canon = name, person = null;
    for (const p of Object.values(ctx.people())) if (p.name && p.name.toLowerCase() === low) { person = p; canon = p.name; break; }
    if (!person) for (const m of ctx.items()) { const k = (m.cats || []).find(x => x.toLowerCase() === low); if (k) { canon = k; break; } }
    const mine = ctx.items().filter(m => (m.cats || []).includes(canon));
    return { name: canon, country: person?.country || "", cover: person?.cover || "", hasDoc: !!person, urls: new Set(mine.map(m => m.url)) };
  }

  async function doRow(r) {
    const err = checkRow(r); if (err) throw new Error(err);
    const orig = direct(r.link), u = new URL(orig);
    const asImage = orig !== r.link.trim() || IMG_EXT.test(u.pathname);
    let imgs, raw = "", name = r.name;
    if (asImage) { imgs = [u.href]; name = name || nameOf(u.href); }
    else { raw = await readPage(u.href); imgs = extractImages(raw, u.href); if (!name) name = guessName(raw, u.href).replace(/,/g, " ").trim(); }
    if (!name) throw new Error("Name not found: add a “name” column");
    if (!imgs.length) throw new Error("No images found on the page");
    const mw = +minW.value || 0, mh = +minH.value || 0, max = Math.min(450, Math.max(1, +maxPer.value || 300));

    await ctx.load(ctx.canon(name));
    const prof0 = findProfile(name);
    const cand = [...new Set(imgs)].filter(x => !prof0.urls.has(x) && (asImage || !urlTooSmall(x, mw, mh))).slice(0, Math.ceil(max * 1.5));
    if (!cand.length) return { name: prof0.name, fresh: 0, skipped: true };

    // country lookup and image checks run at the same time
    let code = r.country ? ccFind(r.country) : ""; if (code === null) code = "";
    const guess = !code && !prof0.country
      ? countryOf(prof0.name).then(l => ccGuess(l) || (raw ? countryFromText(raw) : ""))
      : Promise.resolve("");
    const [good, guessed] = await Promise.all([goodImages(cand, mw, mh), guess]);
    if (!code) code = guessed || "";

    return withLock(prof0.name.toLowerCase(), async () => {
      const prof = findProfile(name);                       // fresh: another link of this person may have just finished
      const todo = good.filter(x => !prof.urls.has(x)).slice(0, max);
      if (!todo.length) return { name: prof.name, fresh: 0, skipped: true };
      const now = Date.now(), b = F.writeBatch(db), ids = await Promise.all(todo.map(x => hid(prof.name.toLowerCase() + "\n" + x)));
      todo.forEach((x, i) => {
        const ref = F.doc(db, "images", ids[i]);
        b.set(ref, { id: ref.id, url: x, thumb: x, ext: extOf(x), title: nameOf(x) || prof.name, cats: [prof.name], short: "", blocks: [], popular: false, lic: "", added: now + i });
      });
      const person = { name: prof.name };
      if (code && !prof.country) person.country = code;
      if (!prof.hasDoc) person.added = now;
      if (!prof.cover) person.cover = ids[0];
      b.set(F.doc(db, "people", pid(prof.name)), person, { merge: true });
      await b.commit();
      todo.forEach(x => prof.urls.add(x));
      created.set(prof.name.toLowerCase(), { name: prof.name, country: person.country || prof.country, cover: person.cover || prof.cover, urls: prof.urls });
      return { name: prof.name, fresh: todo.length, isNew: !prof.hasDoc, skipped: false };
    });
  }

  /* --- run: a small pool of workers --- */
  const tot = { photos: 0, newP: 0, oldP: 0 };
  async function run(idxs) {
    if (busy || !idxs.length) return;
    if (!rights.checked) return say("Tick the box to confirm you may show these images.", "bad");
    busy = true; stopped = false; started = true; file.disabled = true; pasteBtn.disabled = true; stop.hidden = false; buttons();
    bar.hidden = false; bar.max = idxs.length; bar.value = 0;
    let next = 0, done = 0; const t0 = Date.now();
    const status = () => {
      const left = idxs.length - done, eta = done ? Math.round((Date.now() - t0) / done * left / 1000) : 0;
      say((stopped ? "Stopping… " : "Working… ") + done + " of " + idxs.length + " done" + (done && left ? " · about " + (eta >= 60 ? Math.ceil(eta / 60) + " min" : eta + " sec") + " left" : "") + " · " + tot.photos + " photo(s) published");
    };
    const worker = async () => {
      while (!stopped && next < idxs.length) {
        const i = idxs[next++]; mark(i, "run");
        try {
          const res = await doRow(rows[i]);
          if (res.skipped) mark(i, "skip", res.name + ": nothing new to add");
          else { tot.photos += res.fresh; res.isNew ? tot.newP++ : tot.oldP++; mark(i, "ok", (res.isNew ? "New profile “" : "Added to “") + res.name + "”: " + res.fresh + " photo(s)"); }
        } catch (e) { mark(i, "fail", "Error: " + (e.message || e)); }
        done++; bar.value = done; status();
      }
    };
    const n = Math.min(+par.value || 1, idxs.length);
    await Promise.all(Array.from({ length: n }, (_, w) => sleep(w * 700).then(worker)));
    idxs.forEach(i => { if (rows[i].st === "run") mark(i, "stop"); });
    const fail = count("fail");
    say((stopped ? "Stopped. " : "Done. ") + tot.photos + " photo(s) published · " + tot.newP + " new profile(s) · " + tot.oldP + " existing profile(s) updated" + (fail ? " · " + fail + " failed (see “Retry failed”)" : "") + ".", fail ? "bad" : "ok");
    busy = false; file.disabled = false; pasteBtn.disabled = false; stop.hidden = true; buttons();
  }
  go.onclick = () => run(rows.map((r, i) => (r.st === "wait" || r.st === "stop") ? i : -1).filter(i => i >= 0));
  retry.onclick = () => {
    const idx = rows.map((r, i) => r.st === "fail" ? i : -1).filter(i => i >= 0);
    idx.forEach(i => { const e = checkRow(rows[i]); if (e) mark(i, "fail", e); else mark(i, "wait"); });
    run(idx.filter(i => rows[i].st === "wait"));
  };
  stop.onclick = () => { stopped = true; stop.hidden = true; };
  report.onclick = () => {
    const q = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const csv = "\uFEFFlink,name,country,status,note\r\n" + rows.map(r => [r.link, r.name, r.country, r.st, r.note].map(q).join(",")).join("\r\n");
    const a = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: "bulk-report-" + new Date().toLocaleDateString("en-CA") + ".csv" });
    document.body.append(a); a.click(); a.remove();
  };
  wrap.api = { load: readFile, start: ok => { rights.checked = ok; go.click(); }, stop: () => stop.click() };
  return wrap;
}


function parseDelimited(text) {
  text = text.replace(/^\uFEFF/, "");
  const first = text.split("\n")[0], sep = first.split(";").length > first.split(",").length ? ";" : first.includes("\t") ? "\t" : ",";
  const rows = []; let row = [], v = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += ch; }
    else if (ch === '"' && !v) q = true;
    else if (ch === sep) { row.push(v); v = ""; }
    else if (ch === "\n") { row.push(v); rows.push(row); row = []; v = ""; }
    else if (ch !== "\r") v += ch;
  }
  if (v || row.length) { row.push(v); rows.push(row); }
  return rows;
}
let xlsxLoad = null;
const loadXlsx = () => xlsxLoad || (xlsxLoad = new Promise((ok, no) => {
  if (window.XLSX) return ok(window.XLSX);
  const s = el("script", { src: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", onload: () => ok(window.XLSX), onerror: () => no(new Error("Could not load the Excel reader. Save the sheet as CSV and upload that.")) });
  document.head.append(s);
}));

// Har naam (ya bina naam wale link) ka ek hi web. Same file = same batwara.
function share(list, n) {
  const who = new Map(), load = [0, 0, 0, 0, 0];
  return list.filter(r => {
    const k = (r.name || direct(r.link)).toLowerCase(), w = who.get(k) ?? load.indexOf(Math.min(...load));
    who.set(k, w); load[w]++; return w === n - 1;
  });
}
// Fixed image id: do web same photo likhen to bhi ek hi record banta hai.
const hid = async t => "b" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].slice(0, 12).map(x => x.toString(16).padStart(2, "0")).join("");

const V = "https://www.gstatic.com/firebasejs/10.12.2/";
const [{ initializeApp }, A, F] = await Promise.all(["app", "auth", "firestore"].map(x => import(V + "firebase-" + x + ".js")));
const app = initializeApp(window.FIREBASE_CONFIG), auth = A.getAuth(app), db = F.getFirestore(app);
addCss();
const root = document.getElementById("root"), n = +document.body.dataset.web || 0;
const getKey = () => sessionStorage.getItem("jinaKey") || "";
const keyBox = () => el("label", {}, "Jina API key (optional, tez speed ke liye)", el("input", { type: "password", value: getKey(), oninput: e => sessionStorage.setItem("jinaKey", e.target.value.trim()) }));

function login() {
  const em = el("input", { type: "email", placeholder: "Admin email" }), pw = el("input", { type: "password", placeholder: "Password" }), err = el("p", { role: "alert" });
  root.replaceChildren(el("h2", { textContent: "Admin sign in" }), em, pw, el("button", { className: "go", textContent: "Sign in", onclick: () =>
    A.signInWithEmailAndPassword(auth, em.value.trim(), pw.value).catch(() => { err.textContent = "Email ya password galat hai."; }) }), err);
}

async function worker() {
  let people = {};
  await new Promise((ok, no) => F.onSnapshot(F.collection(db, "people"), s => { people = {}; s.forEach(d => { const v = d.data(); if (v.name) people[v.name] = v; }); ok(); }, no));
  const cache = new Map(), done = new Map();   // sirf zaroori person ki images padhi jati hain
  const ctx = { F, db, people: () => people, items: () => [...done.values()].flat(),
    canon: name => Object.keys(people).find(k => k.toLowerCase() === name.toLowerCase()) || name,
    load: name => {
      if (!cache.has(name)) cache.set(name, F.getDocs(F.query(F.collection(db, "images"), F.where("cats", "array-contains", name)))
        .then(s => { done.set(name, s.docs.map(d => d.data())); }).catch(e => { cache.delete(name); throw e; }));
      return cache.get(name);
    } };
  const box = mountBulk(ctx, { n, key: getKey });
  root.replaceChildren(el("h2", { textContent: "Web " + n + " / 5" }), keyBox(), box);
  window.bulk = box.api;
}

function panel() {
  const frames = [1, 2, 3, 4, 5].map(i => el("iframe", { src: "web" + i + ".html", title: "Web " + i }));
  const each = fn => frames.forEach(f => f.contentWindow.bulk && fn(f.contentWindow.bulk));
  const file = el("input", { type: "file", accept: ".csv,.txt,.tsv,.xlsx,.xls", onchange: () => { const f = file.files[0]; if (f) each(b => b.load(f)); file.value = ""; } });
  const paste = el("textarea", { rows: 3, placeholder: "link, name, country (ek line mein ek)" });
  const rights = el("input", { type: "checkbox" });
  root.replaceChildren(el("h2", { textContent: "Bulk add: 5 web ek saath" }), keyBox(),
    el("label", {}, "CSV / Excel file (ek baar, paanchon mein bat jayegi)", file),
    el("label", {}, "Ya links paste karein", paste),
    el("button", { type: "button", textContent: "Pasted links baanto", onclick: () => { const f = new File([paste.value], "pasted.csv"); each(b => b.load(f)); } }),
    el("label", { className: "chk" }, rights, "These images are public and I have the right to show them"),
    el("p", {}, el("button", { className: "go", type: "button", textContent: "Start all 5", onclick: () => rights.checked ? each(b => b.start(true)) : alert("Pehle box tick karein.") }), " ",
      el("button", { type: "button", textContent: "Stop all", onclick: () => each(b => b.stop()) })),
    el("div", { className: "five" }, ...frames));
}

A.onAuthStateChanged(auth, u => {
  if (!u) return login();
  if (n) worker().catch(e => { root.textContent = "Database error: " + e.message; }); else panel();
});
