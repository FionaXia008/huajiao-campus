const $ = (s) => document.querySelector(s),
  page = document.body.dataset.page,
  db = JSON.parse(localStorage.flowerMap || "null") || seed,
  role = sessionStorage.flowerRole || "guest",
  admin = role === "admin",
  student = role === "student",
  qs = new URLSearchParams(location.search),
  id = +qs.get("id");
let cat = db.cats.includes(qs.get("cat")) ? qs.get("cat") : "",
  q = qs.get("q") || "",
  pick = id,
  edit = 0;
const visible = () => db.places.filter((p) => p.on),
  place = (n) => db.places.find((p) => p.id === n);
const save = () => (localStorage.flowerMap = JSON.stringify(db));
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const state = () => new URLSearchParams({ q, cat }).toString(),
  url = (p, n) => `${p}.html?${state()}&id=${n || ""}`;
const filtered = () =>
  visible().filter(
    (p) =>
      (!cat || cat === p.cat) &&
      [p.name, p.cat, p.loc, p.bio]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
const toggle = (a, v) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
if (page === "detail" && place(id)?.on) {
  db.visits[id] = (db.visits[id] || 0) + 1;
  save();
}
