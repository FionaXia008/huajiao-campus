const clock = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const hhmm = (t) =>
  [Math.floor(t / 60) % 24, t % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
const toMinutes = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
function opened(p, t = clock()) {
  if (/^(全天|24小时)$/.test(p.hours)) return true;
  const h = p.hours.match(
    /^([01]\d:[0-5]\d|2[0-3]:[0-5]\d)\s*[-–—至]\s*([01]\d:[0-5]\d|2[0-3]:[0-5]\d|24:00)$/,
  );
  if (!h) return null;
  const a = toMinutes(h[1]),
    b = toMinutes(h[2]);
  t %= 1440;
  return a <= b ? t >= a && t < b : t >= a || t < b;
}
function statusTag(p, t) {
  const ok = opened(p, t);
  return (
    '<em class="' +
    (ok ? "open" : "shut") +
    '">' +
    (ok ? "开放中" : ok === false ? "未开放" : "待确认") +
    "</em>"
  );
}
const live = (n) => place(n)?.on;
let onlyOpen = qs.get("open") === "1",
  routeMode = false,
  fromId = live(+qs.get("from")) ? +qs.get("from") : visible()[0]?.id,
  toId = live(+qs.get("to"))
    ? +qs.get("to")
    : visible().find((p) => p.id !== fromId)?.id,
  depart = clock(),
  pace = 75,
  zoom = 1;
routeMode = page === "index" && live(+qs.get("to")) && visible().length > 1;
if (fromId === toId) fromId = visible().find((p) => p.id !== toId)?.id;
const defaults = [2, 4, 1, 3];
let stops = (db.itinerary || defaults).filter(live);
const { origin, nodes, roads } = streetPlans[zone];
const keys = Object.keys(nodes);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pos = (p) => [origin[0] + p.x * 9, origin[1] + p.y * 9];
const roadNode = (p) =>
  p.node ||
  keys.reduce((a, b) =>
    distance(pos(p), nodes[a]) < distance(pos(p), nodes[b]) ? a : b,
  );
const adj = Object.fromEntries(keys.map((k) => [k, []]));
for (const road of roads) {
  const seq = road.split(" ");
  for (let j = 1; j < seq.length; j++) {
    let a = seq[j - 1],
      b = seq[j];
    adj[a].push(b);
    adj[b].push(a);
  }
}
// Dijkstra 在手工标注的路网上求最短折线，非现场导航。各点位只接到附近道路。
function walk(a, b) {
  const first = roadNode(a),
    last = roadNode(b),
    remain = new Set(keys);
  const dist = Object.fromEntries(keys.map((k) => [k, Infinity])),
    prev = {};
  dist[first] = 0;
  while (remain.size) {
    const u = [...remain].reduce((x, y) => (dist[x] < dist[y] ? x : y));
    if (u === last) break;
    remain.delete(u);
    for (const v of adj[u]) {
      const d = dist[u] + distance(nodes[u], nodes[v]);
      if (d < dist[v]) {
        dist[v] = d;
        prev[v] = u;
      }
    }
  }
  const seq = [last];
  while (prev[seq[0]]) seq.unshift(prev[seq[0]]);
  const points = seq.map((k) => nodes[k].map((v, i) => (v - origin[i]) / 9));
  const m = Math.round(dist[last]);
  return {
    points,
    m,
    mins: Math.ceil(m / pace),
    via: "校图蓝线止于邻近道路",
  };
}
function amap(p) {
  const s =
    "华东交通大学" + (zone ? "南区" : "北区") + p.name.replace(/^[南北]区/, "");
  return `<a href="https://uri.amap.com/search?keyword=${encodeURIComponent(s)}&amp;city=南昌市&amp;callnative=0" target="_blank" rel="noopener noreferrer">高德搜索 ↗</a>`;
}
const hue = (p) =>
  ["#275bb1", "#bd511f", "#08705a"][db.cats.indexOf(p.cat) % 3] || "#125847";
// 双港校区的近似地图视野。以道路节点关联，后台改动坐标后不再使用旧参照。
const centers = [
  [115.8688, 28.74735],
  [115.8701, 28.73955],
];
const mapRefs = [
  {
    lib: [115.86968, 28.74693],
    eng: [115.87183, 28.74771],
    track: [115.86929, 28.75077],
    meal: [115.86622, 28.74584],
    hall31: [115.86689, 28.74432],
    sport: [115.86742, 28.74522],
    gate: [115.86852, 28.74376],
    aud: [115.86945, 28.74627],
    court: [115.86884, 28.74926],
    h35: [115.86811, 28.74615],
    h39: [115.87031, 28.74851],
    h40: [115.87001, 28.74891],
    tennis: [115.8677, 28.74929],
    west: [115.86524, 28.74625],
    club: [115.87186, 28.74842],
  },
  {
    lib: [115.86959, 28.73677],
    eng: [115.86881, 28.73924],
    track: [115.87229, 28.73675],
    meal: [115.87306, 28.73743],
    gate: [115.86849, 28.74294],
    tennis: [115.87085, 28.73887],
    west: [115.86696, 28.73734],
    aud: [115.86756, 28.73905],
    court: [115.8717, 28.73811],
    yifu: [115.86784, 28.73627],
    clinic: [115.87001, 28.73921],
    elegant: [115.87097, 28.74042],
    music: [115.86748, 28.73849],
    main: [115.86998, 28.73806],
    lake: [115.86903, 28.74224],
  },
];
let legIndex = 0;
const mapLabels = ["校方平面图", "高德地图", "高德卫星图"];
function mapView(arr, route = []) {
  const online = layer !== "campus" && navigator.onLine;
  const toolbar = mapLabels
    .map(
      (name, i) =>
        `<button type="button" data-do="layer" data-id="${i}" aria-pressed="${(online ? layer : "campus") === mapLayers[i]}">${name}</button>`,
    )
    .join("");
  const hint = navigator.onLine
    ? ""
    : '<div class="offlineHint">网络已断开，当前显示离线校图。</div>';
  return `<div class="atlas">
   <div class="layerRow"><div class="layerTabs" role="group" aria-label="切换底图">${toolbar}</div>
   <span>${region} · ${online ? "在线地图" : "离线可用"}</span></div>
   ${hint}${online ? onlineView(arr, route) : schoolView(arr, route)}</div>`;
}
function onlineView(arr, route) {
  const params = new URLSearchParams({
    platform: "pc",
    src: "huajiao-campus",
    maptype: layer === "satellite" ? "satellite" : "roadmap",
  });
  const ref = (p) => p && mapRefs[zone][p.node];
  const title = "华东交通大学双港校区 · " + region;
  let mode = "view",
    label = title,
    legs = "";
  legIndex = Math.min(legIndex, Math.max(route.length - 2, 0));
  const a = route[legIndex],
    b = route[legIndex + 1];
  const focus =
    a || arr.find((p) => p.id === pick) || (arr.length === 1 ? arr[0] : null);
  if (route.length > 2) {
    legs =
      '<div class="legTabs" aria-label="选择步行路段">' +
      route
        .slice(1)
        .map((p, i) =>
          btn(
            "leg",
            i + 1 + " → " + (i + 2),
            i,
            i === legIndex ? "primary" : "",
          ),
        )
        .join("") +
      "</div>";
  }
  if (ref(a) && ref(b)) {
    mode = "dir";
    params.set("from", [...ref(a), a.name].join(","));
    params.set("to", [...ref(b), b.name].join(","));
    params.set("type", "walk");
    label = a.name + " → " + b.name + " · 高德步行";
  } else {
    const showPin = ref(focus) && !b;
    const [lng, lat] = showPin ? ref(focus) : centers[zone];
    params.set("lng", lng);
    params.set("lat", lat);
    params.set("zoom", showPin ? 17 : 16);
    if (showPin) {
      mode = "place";
      params.set("name", focus.name);
      params.set("address", title + " · 校图估位");
      label = focus.name + " · 近似位置";
    } else if (focus) label = "缺少坐标，显示" + region + "全景";
  }
  const src = "https://www.amap.com/ssr/embed/" + mode + "?" + params;
  return `${legs}<div class="onlineMap"><iframe title="${esc(label)}" src="${esc(src)}" referrerpolicy="no-referrer" allowfullscreen></iframe></div>
   <div class="onlineNote"><b>${esc(label)}</b><div>${btn("reloadMap", "重新加载")}<a target="_blank" rel="noopener noreferrer" href="${esc(src)}">单独打开 ↗</a></div></div>
   <div class="onlineHelp">${mode === "dir" ? "起终点为估位，地图内路线由高德计算。课间与行程时间采用校图估算。" : '可拖动地图。<span class="desktopHelp">按住 Ctrl 或 ⌘ 滚轮缩放。</span>地点为估位，现场以路牌为准。'}</div>`;
}
// 断网时恢复校图，不清除地点、筛选或行程。
function refreshLayer() {
  if (page === "index" && $(".atlas")) explore();
  else if (page === "tour") render();
}
window.addEventListener("offline", refreshLayer);
window.addEventListener("online", refreshLayer);

function schoolView(arr, route) {
  const paths = route.slice(1).map((p, i) =>
    walk(route[i], p)
      .points.map(([x, y]) => x * 9 + "," + y * 9)
      .join(" "),
  );
  return `<div class="canvas" data-zone="${zone}"><div class="viewport"><div class="map official" style="--ox:${origin[0]};--oy:${origin[1]};width:${100 * zoom}%">
 <svg class="lines" viewBox="0 0 900 900" preserveAspectRatio="none" aria-hidden="true">${paths.map((points) => `<polyline points="${points}" stroke="white" stroke-width="11"/><polyline points="${points}" stroke="#1b4db9" stroke-width="6"/><polyline points="${points}" stroke="#fff" stroke-dasharray="2 12" stroke-width="2"/>`).join("")}</svg>
 ${arr
   .map((p) => {
     const i = route.indexOf(p);
     const pt = nodes[roadNode(p)];
     const cx = i >= 0 ? (pt[0] - origin[0]) / 9 : p.x,
       cy = i >= 0 ? (pt[1] - origin[1]) / 9 : p.y;
     return `<button aria-label="${esc(p.name)}" title="${esc(p.name)}" class="pin ${(pick === p.id && !route.length) || i >= 0 ? "selected" : ""}" style="left:${cx}%;top:${cy}%;--tone:${hue(p)}" data-do="${route.length ? "routePin" : "pin"}" data-id="${p.id}"><i>${i >= 0 ? (routeMode ? (i ? "终" : "起") : i + 1) : String(p.id).padStart(2, "0")}</i><span>${esc(p.name)}</span></button>`;
   })
   .join("")}
 </div></div><div class="compass">▲ N　${region}</div><a class="school" target="_blank" rel="noopener" href="img/ecjtu.jpg">© 华东交通大学 · 全图 ↗</a>
 <div class="magnify"><button aria-label="复位地图" data-do="fit">⌖</button><button aria-label="放大地图" data-do="zoom" data-id="1" ${zoom >= 3 ? "disabled" : ""}>＋</button><button aria-label="缩小地图" data-do="zoom" data-id="-1" ${zoom <= 1 ? "disabled" : ""}>−</button></div></div>`;
}
function options(current, exclude) {
  return visible()
    .filter((p) => p.id !== exclude)
    .map(
      (p) =>
        `<option value="${p.id}" ${p.id === current ? "selected" : ""}>${esc(p.name)}</option>`,
    )
    .join("");
}
const routeLink = (p) =>
  visible().length > 1
    ? link(inZone("index") + "&to=" + p.id, "去这里", "go")
    : "";
function routePanel() {
  let a = place(fromId),
    b = place(toId),
    w = walk(a, b),
    eta = depart + w.mins;
  return `<section class="planner"><div class="kicker">WALK　/　模拟路程与时段</div><h2>从哪儿出发？</h2>
 <div class="pair"><div><label>起点<select id="orig">${options(fromId, toId)}</select></label>
 <label>终点<select id="dest">${options(toId, fromId)}</select></label></div>${btn("swap", "⇅", 0, "swap")}</div>
 <div class="pair"><label>出发时间<input type="time" id="when" value="${hhmm(depart)}"></label><label>步速<select id="speed">${[55, 75, 95].map((n, i) => `<option value="${n}" ${n === pace ? "selected" : ""}>${["慢走", "正常", "快走"][i]}</option>`).join("")}</select></label></div>
 <div class="estimate"><small>校图估算 · 课间参考</small><strong>${w.mins} 分钟</strong>　约 ${w.m} 米<p>${eta >= 1440 ? "次日 " : ""}${hhmm(eta)} 到达　${statusTag(b, eta)}</p></div>
 <p>${layer === "campus" || !navigator.onLine ? w.via : "高德路线与校图估算可能不同"}。${esc(b.loc)}</p>
 ${link(inZone("detail") + "&id=" + b.id, "查看详情 →", "primary")} ${btn("addStop", stops.includes(b.id) ? "查看行程" : "加入行程", b.id)}
 <p class="caption">校图路口间估算 · 不含楼内时间 · ${pace} 米/分，仅作模拟演示</p></section>`;
}
function tripView() {
  const route = stops.map(place);
  const legs = route.map((p, i) => (i ? walk(route[i - 1], p) : null));
  const mins = legs.reduce((t, r) => t + (r?.mins || 0), 0);
  const done = route.filter((p) => student && db.stamps.includes(p.id)).length;
  return `<div class="triphead"><div><small>DAY TRIP　 /　 我的路线</small><h1>一日行程</h1></div><div>${btn("preset", "上课日", 0)} ${btn("preset", "运动日", 1)} ${btn("preset", "迎新日", 2)}</div></div>
 <div class="split">${mapView(route, route)}<section class="trip"><small>行程概览　/　校图估算</small><h2>${route.length} 站 · 约 ${mins} 分钟</h2>
 <p>${student ? "已打卡 " + done + " / " + route.length : "登录学生账号可记录打卡"}　·　不含停留时间</p>
 ${route.map((p, i) => `<article>${i ? `<small class="leg">↓ 步行约 ${legs[i].mins} 分钟　${legs[i].m} 米</small>` : ""}<div class="station"><a href="${inZone("detail")}&id=${p.id}">${i + 1}　${esc(p.name)}${student && db.stamps.includes(p.id) ? " ✓" : ""}</a><div>${i ? btn("earlier", "上移", i) : ""}${btn("drop", "移除", i)}</div></div></article>`).join("")}
 <div class="pair"><select id="extra" aria-label="添加地点"><option value="">选择下一站</option>${visible()
   .filter((p) => !stops.includes(p.id))
   .map((p) => `<option value="${p.id}">${esc(p.name)}</option>`)
   .join("")}</select>${btn("append", "添加", 0, "primary")}</div>
 <p class="caption">自动保存在此浏览器。点站名看详情，点上移调顺序。</p></section></div>`;
}
function itinerary(ids) {
  db.itinerary = stops = ids.filter(live);
  save();
  if (page === "tour") render();
  else location.href = inZone("tour");
}
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "orig") fromId = +t.value;
  else if (t.id === "dest") toId = +t.value;
  else if (t.id === "when" && t.value) depart = toMinutes(t.value);
  else if (t.id === "speed") pace = +t.value;
  else return;
  explore();
});
function walkAction(a, n) {
  if (a === "layer" || a === "leg" || a === "reloadMap") {
    if (a === "layer") layer = mapLayers[n] || "campus";
    if (a === "leg") legIndex = n;
    const params = new URLSearchParams(location.search);
    params.set("layer", layer);
    history.replaceState(null, "", "?" + params);
    if (page === "tour") render();
    else explore();
    return true;
  }
  if (a === "fit") {
    zoom = 1;
    $(".map").style.width = "100%";
    for (const b of document.querySelectorAll("[data-do=zoom]"))
      b.disabled = b.dataset.id === "-1";
    return true;
  }
  if (a === "spare") {
    spare = n;
    explore();
  } else if (a === "choose") {
    toId = n;
    zoom = 1;
    explore();
    $(".canvas").scrollIntoView({ block: "start", behavior: "smooth" });
  } else if (a === "quick") {
    routeMode = true;
    zoom = 1;
    fromId = live(2) ? 2 : visible()[0].id;
    spare = n;
    toId =
      possibleStops()[0]?.p.id || visible().find((p) => p.id !== fromId).id;
    explore();
    $(".breakBox").scrollIntoView({ block: "center", behavior: "smooth" });
  } else if (a === "zoom") {
    const pane = $(".viewport"),
      cx = (pane.scrollLeft + pane.clientWidth / 2) / zoom,
      cy = (pane.scrollTop + pane.clientHeight / 2) / zoom;
    zoom = Math.min(3, Math.max(1, zoom + n * 0.5));
    $(".map").style.width = zoom * 100 + "%";
    pane.scrollLeft = cx * zoom - pane.clientWidth / 2;
    pane.scrollTop = cy * zoom - pane.clientHeight / 2;
    for (const b of document.querySelectorAll("[data-do=zoom]"))
      b.disabled = +b.dataset.id > 0 ? zoom === 3 : zoom === 1;
  } else if (a === "routePin") location.href = inZone("detail") + "&id=" + n;
  else if (a === "preset")
    itinerary([defaults, [6, 9, 3], [zone ? 5 : 7, 2, 1, 4]][n]);
  else if (a === "drop") itinerary(stops.filter((_, i) => i !== n));
  else if (a === "earlier") {
    [stops[n], stops[n - 1]] = [stops[n - 1], stops[n]];
    itinerary(stops);
  } else if (a === "append") {
    const k = +$("#extra").value;
    if (k) itinerary([...stops, k]);
    else tell("请选择下一站");
  } else if (a === "addStop")
    itinerary(stops.includes(n) ? stops : [...stops, n]);
  else if (a === "swap") {
    [fromId, toId] = [toId, fromId];
    explore();
  } else if (a === "switchMode" || a === "now") {
    if (a === "switchMode") {
      routeMode = !routeMode;
      zoom = 1;
    } else {
      onlyOpen = !onlyOpen;
      pick = 0;
    }
    explore();
    if (!routeMode) history.replaceState(null, "", "?" + state());
  } else return false;
  return true;
}

// 给回教室留出 3 分钟。检查完整停留区间，排除开放时间未知的地点。
if (/^([01]\d|2[0-3]):[0-5]\d$/.test(qs.get("time")))
  depart = toMinutes(qs.get("time"));
if ([55, 75, 95].includes(+qs.get("pace"))) pace = +qs.get("pace");
let spare = [20, 30, 45].includes(+qs.get("spare")) ? +qs.get("spare") : 30;
function possibleStops() {
  const start = place(fromId);
  return visible()
    .filter((p) => p !== start)
    .map((p) => {
      const w = walk(start, p),
        arrive = depart + w.mins;
      let stay = 0,
        limit = spare - w.mins * 2 - 3;
      while (stay < limit && opened(p, arrive + stay) === true) stay++;
      return { p, stay, arrive, back: arrive + stay + w.mins };
    })
    .filter((r) => r.stay >= 5)
    .sort((a, b) => b.stay - a.stay);
}
function breakBox() {
  const choices = possibleStops();
  return `<section class="breakBox"><div class="breakHead"><div><small>BREAK　/　按校图估算</small><h2>课间去哪儿？</h2></div>
 <div class="choices">${[20, 30, 45].map((n) => btn("spare", n + " 分钟", n, n === spare ? "primary" : "")).join("")}</div></div>
 <p>从${esc(place(fromId).name)} ${hhmm(depart)} 出发，扣除往返并预留 3 分钟，只列可停留至少 5 分钟的地点。点击查看路线。</p>
 <div class="suggest">${choices.map((r) => `<button data-do="choose" data-id="${r.p.id}" aria-pressed="${r.p.id === toId}">${photo(r.p)}<span><b>${esc(r.p.name)}</b>　可留 ${r.stay} 分钟<small>${hhmm(r.arrive)} 到达 · ${hhmm(r.back)} 返回</small></span></button>`).join("") || "<span>没有合适地点，试试延长课间或更改出发时间。</span>"}</div></section>`;
}
function planURL() {
  if (!routeMode) return;
  history.replaceState(
    null,
    "",
    "?" +
      state() +
      "&" +
      new URLSearchParams({
        from: fromId,
        to: toId,
        time: hhmm(depart),
        pace,
        spare,
      }),
  );
}
function keepViewport() {
  const before = $(".viewport");
  if (!before) return () => {};
  const x = before.scrollLeft,
    y = before.scrollTop;
  return () => {
    const v = $(".viewport");
    if (v) {
      v.scrollLeft = x;
      v.scrollTop = y;
    }
  };
}

// 标签挤在一起时仅显示编号，列表保留完整地名。
function fitLabels() {
  const frame = document.querySelector(".map.official");
  if (!frame) return;
  const pins = Array.from(frame.querySelectorAll(".pin"));
  pins.forEach((p) => {
    p.classList.remove("compact");
    p.style.translate = "";
  });
  const r = pins.map((p) => p.getBoundingClientRect());
  for (let i = 0; i < pins.length; i++) {
    const a = r[i];
    if (
      r.some(
        (b, j) =>
          i !== j &&
          a.left < b.right + 3 &&
          a.right + 3 > b.left &&
          a.top < b.bottom + 3 &&
          a.bottom + 3 > b.top,
      )
    )
      pins[i].classList.add("compact");
  }
  // 窄屏下相邻数字仍可能相交，只平移标记，保留道路与原始坐标。
  const boxes = pins.map((p) => p.getBoundingClientRect());
  const delta = pins.map(() => [0, 0]);
  for (let round = 0; round < 12; round++) {
    let changed = false;
    boxes.forEach((a, i) => {
      for (let j = i + 1; j < boxes.length; j++) {
        const b = boxes[j];
        const x =
          a.left +
          a.width / 2 +
          delta[i][0] -
          b.left -
          b.width / 2 -
          delta[j][0];
        const y =
          a.top +
          a.height / 2 +
          delta[i][1] -
          b.top -
          b.height / 2 -
          delta[j][1];
        const dx = (a.width + b.width) / 2 + 2 - Math.abs(x);
        const dy = (a.height + b.height) / 2 + 2 - Math.abs(y);
        if (dx <= 0 || dy <= 0) continue;
        const axis = dx < dy ? 0 : 1;
        const step =
          Math.sign((axis ? y : x) || 1) * Math.ceil(Math.min(dx, dy) / 2);
        delta[i][axis] += step;
        delta[j][axis] -= step;
        changed = true;
      }
    });
    if (!changed) break;
  }
  pins.forEach((pin, i) => {
    const [x, y] = delta[i];
    if (x || y) pin.style.translate = x + "px " + y + "px";
  });
}
window.addEventListener("resize", fitLabels);
new MutationObserver((records) => {
  if (
    records.some(
      (r) => r.type === "childList" || r.target.matches(".map.official"),
    )
  )
    fitLabels();
}).observe(document.querySelector("main"), {
  subtree: true,
  childList: true,
  attributes: true,
  attributeFilter: ["style"],
});
