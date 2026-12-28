const zone = new URLSearchParams(location.search).get("zone") === "1" ? 1 : 0;
const region = zone ? "南区" : "北区",
  seed = campuses[zone],
  keyName = "ecjtuPlan1_" + zone;
const $ = (s) => document.querySelector(s),
  page = document.body.dataset.page,
  db = JSON.parse(localStorage[keyName] || "null") || seed,
  role = sessionStorage.flowerRole || "guest",
  admin = role === "admin",
  student = role === "student",
  qs = new URLSearchParams(location.search),
  id = +qs.get("id");
const mapLayers = ["campus", "amap", "satellite"];
let layer = mapLayers.includes(qs.get("layer")) ? qs.get("layer") : "campus";
const inZone = (file, z = zone) => file + ".html?zone=" + z + "&layer=" + layer;
let cat = db.cats.includes(qs.get("cat")) ? qs.get("cat") : "",
  q = qs.get("q") || "",
  pick = id,
  edit = 0;
const visible = () => db.places.filter((p) => p.on),
  place = (n) => db.places.find((p) => p.id === n);
const save = () => (localStorage[keyName] = JSON.stringify(db));
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const state = () =>
    new URLSearchParams({
      zone,
      layer,
      q,
      cat,
      open: onlyOpen ? 1 : 0,
    }).toString(),
  url = (p, n) => `${p}.html?${state()}&id=${n || ""}`;
// 名称优先，未命中名称时再查简介或位置，避免把附近楼栋也列为目的地。
function findPlaces(data, area, category = "", openOnly = false) {
  const candidates = data.places.filter(
    (p) =>
      p.on &&
      (!category || category === p.cat) &&
      (!openOnly || opened(p) === true),
  );
  const query = q.trim().toLowerCase().replace(/\s+/g, "");
  const hit = (text) => text.toLowerCase().replace(/\s+/g, "").includes(query);
  const matches = candidates.filter((p) =>
    [
      p.name,
      area + p.name,
      p.name.replace(/^教(\d+)栋$/, "$1号教学楼"),
      p.name.replace(/^教(\d+)栋$/, "$1栋教学楼"),
      p.name.replace(/^教(\d+)栋$/, "$1号楼"),
      p.name.replace(/^教(\d+)栋$/, "$1教学楼"),
      p.name === "一品园食堂" ? "南区第一食堂" : "",
      p.name === "尔雅园食堂" ? "南区第二食堂" : "",
    ].some(hit),
  );
  return matches.length
    ? matches
    : candidates.filter((p) => [p.cat, p.loc, p.bio].some(hit));
}
const filtered = () => findPlaces(db, region, cat, onlyOpen);
function otherRegion() {
  if (!q.trim()) return "";
  const z = 1 - zone,
    area = z ? "南区" : "北区";
  const other =
    JSON.parse(localStorage["ecjtuPlan1_" + z] || "null") || campuses[z];
  const found = findPlaces(other, area);
  if (!found.length) return "";
  const params = new URLSearchParams({
    zone: z,
    layer,
    q,
    id: found.length === 1 ? found[0].id : "",
  });
  return link(
    page + ".html?" + params,
    "查看" + area + "的 " + found.length + " 个结果 →",
    "primary",
  );
}
const toggle = (a, v) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
if (page === "detail" && place(id)?.on) {
  db.visits[id] = (db.visits[id] || 0) + 1;
  save();
}
