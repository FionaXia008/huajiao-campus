const btn = (action, label, i = 0, cls = "") =>
  `<button type="button" class="${cls}" data-do="${action}" data-id="${i}">${esc(label)}</button>`;
const link = (path, label, cls = "") =>
  `<a class="${cls}" href="${esc(path)}">${esc(label)}</a>`;
// 共用整幅手绘地图，按九宫格位置选取地点插图。
const photo = (p) =>
  `<figure role="img" aria-label="${esc(p.name)}插画" class="landmark" style="background-position:${[1, 50, 99][(p.img - 1) % 3]}% ${[3, 47, 95][Math.floor((p.img - 1) / 3)]}%"></figure>`;
function header() {
  $("header").innerHTML =
    `<nav><a href="index.html" class="logo"><svg viewBox="0 0 40 40" width="37" height="37"><rect width="40" height="40" rx="12" fill="#125847"/><path d="M8 29L13 11 20 25 27 11 32 29" fill="none" stroke="#eaff9e" stroke-width="4" stroke-linejoin="round"/></svg>花椒漫游</a>${Object.entries(
      {
        index: "校园地图",
        list: "地点目录",
        tour: "一日行程",
        ...(admin
          ? { admin: "管理台" }
          : student
            ? { mine: "我的足迹" }
            : { login: "登录" }),
      },
    )
      .map(([k, v]) => link(url(k), v, k === page ? "primary" : ""))
      .join("")}${admin || student ? btn("exit", "退出") : ""}</nav>`;
}
function card(p) {
  return `<article>${photo(p)}<div><small>${esc(p.cat)}　/　${esc(p.hours)}</small><h3>${esc(p.name)}</h3><p>${esc(p.bio)}</p>${link(url("detail", p.id), "查看详情 →", "primary")} ${link(url("index", p.id), "地图定位")}</div></article>`;
}
function explore() {
  header();
  const a = filtered();
  $("#bar").innerHTML =
    ["", ...db.cats]
      .map((s, i) => btn("filter", s || "全部", i, cat === s ? "primary" : ""))
      .join("") + `<small>共 ${a.length} 处</small>`;
  let focus = a.find((p) => p.id === pick);
  $("#results").innerHTML = !a.length
    ? `<section>未找到地点，请更换关键词。 ${btn("clear", "清除筛选")}</section>`
    : page === "list"
      ? `<div class="grid">${a.map(card).join("")}</div>`
      : `<div class="split"><div class="map"><b>北 ↑</b>${a.map((p) => `<button class="pin ${p === focus ? "selected" : ""}" style="left:${p.x}%;top:${p.y}%" data-do="pin" data-id="${p.id}"><i>${String(p.id).padStart(2, "0")}</i><span>${esc(p.name)}</span></button>`).join("")}</div><aside>${focus ? btn("close", "关闭", 0, "close") + card(focus) : `<section><small>EXPLORE　/　北区</small><h2>从哪里出发？</h2><p>点地图标记预览，或从下面选择地点。</p>${a.map((p) => btn("pin", `${String(p.id).padStart(2, "0")}　${p.name}`, p.id, "row")).join("")}</section>`}</aside></div>`;
}
function notes(arr) {
  return (
    arr
      .map(
        (m) =>
          `<div class="note"><small>${esc(m.name)} · ${esc(m.date)} · ${m.done ? "已处理" : "待处理"}</small><p>${esc(m.body)}</p>${admin ? (!m.done ? btn("done", "标记已处理", m.key) : "") + btn("deleteNote", "删除留言", m.key) : ""}</div>`,
      )
      .join("") || "<p>暂无留言</p>"
  );
}
function detail(p) {
  if (!p?.on) return "地点已下架或不存在。" + link("index.html", "回地图");
  return `<div class="split"><article>${photo(p)}<div><small>${esc(p.cat)}　/　${esc(p.hours)}</small><h1>${esc(p.name)}</h1><p>${esc(p.bio)}</p><strong>入口指引</strong><p>${esc(p.loc)}</p>${link(url("index", p.id), "地图定位")}${link(url("list"), "返回目录")}</div></article><section><h2>到访笔记</h2>${admin ? "管理账号请在管理台处理留言。" : btn("fav", db.fav.includes(id) && student ? "取消收藏" : "收藏", id, "primary") + btn("stamp", student && db.stamps.includes(id) ? "撤销打卡" : "到此打卡", id) + `<form id="note"><textarea name="body" placeholder="留下入口提示或纠错，限 160 字"></textarea><button>发布留言</button></form>`}${notes(db.notes.filter((m) => m.id === id))}</section></div>`;
}
function login() {
  return `<section class="login"><small>FLOWER WALK　/　角色体验</small><h1>欢迎回来</h1><p>仅限本地模拟，请勿输入真实密码。</p><form id="login"><label>账号<input name="user" required autocomplete="off"></label><label>密码<input name="pwd" type="password" required autocomplete="off"></label><button class="primary">登录</button></form><p>学生　student / Campus26<br>管理　admin / Garden26</p></section>`;
}
function manage() {
  const p = place(edit) || {};
  return `<h1>管理台</h1><div class="split"><div><section><h2>地点维护</h2><div class="scroll"><table><thead><tr><th>地点</th><th>分类</th><th>操作</th></tr></thead><tbody>${db.places.map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.cat)}</td><td>${btn("edit", "编辑", x.id)}${btn("on", x.on ? "下架" : "上架", x.id)}${btn("del", "删除", x.id)}</td></tr>`).join("")}</tbody></table></div></section><section><h2>留言处理</h2>${notes(db.notes)}</section></div>
<div><section><h2>${edit ? "编辑" : "新增"}地点</h2><form id="point">${Object.entries(
    {
      name: "名称",
      bio: "简介",
      loc: "入口",
      hours: "时段",
      x: "横坐标 (%)",
      y: "纵坐标 (%)",
    },
  )
    .map(
      ([k, l]) =>
        `<label>${l}<input name="${k}" value="${esc(p[k])}" maxlength="${k === "name" ? 10 : 100}" required></label>`,
    )
    .join("")}
<label>分类<select name="cat" required><option value="">请选择</option>${db.cats.map((s) => `<option ${s === p.cat ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label><label>图片<select name="img">${Array.from({ length: 9 }, (_, i) => `<option value="${i + 1}" ${p.img === i + 1 ? "selected" : ""}>插画 ${i + 1}</option>`)}</select></label><button class="primary">保存地点</button>${edit ? btn("edit", "取消") : ""}</form></section>
<section><h2>分类维护</h2>${btn("addCat", "新增分类")}${db.cats.map((s, i) => `<div>${esc(s)} ${btn("rename", "改名", i)}${btn("remove", "删除", i)}</div>`).join("")}</section><section><h2>详情访问量</h2><small>本浏览器累计</small>${db.places.map((x) => `<p>${esc(x.name)}　${db.visits[x.id] || 0}<br><meter min="0" max="${Math.max(1, ...Object.values(db.visits))}" value="${db.visits[x.id] || 0}"></meter></p>`).join("")}</section></div></div>`;
}
function render() {
  header();
  let main = $("main");
  if (page === "index" || page === "list") {
    main.innerHTML = `<small>NORTH CAMPUS　/　${page === "index" ? "01　MAP" : "02　DIRECTORY"}</small><div class="tools"><h1>${page === "index" ? "今天，去哪里？" : "地点目录"}</h1><input type="search" aria-label="搜索地点" placeholder="搜索地点、入口或关键词" value="${esc(q)}"><div id="bar"></div></div><div id="results"></div>`;
    explore();
    return;
  }
  if (page === "login") main.innerHTML = login();
  if (page === "detail") main.innerHTML = detail(place(id));
  if (page === "admin")
    main.innerHTML = admin
      ? manage()
      : "仅管理员可进入。" + link("login.html", "切换账号");
  if (page === "mine")
    main.innerHTML = student
      ? `<h1>我的足迹</h1><h2>收藏夹</h2><div class="grid">${
          visible()
            .filter((p) => db.fav.includes(p.id))
            .map(card)
            .join("") || "还没有收藏"
        }</div><h2>打卡记录</h2>${
          visible()
            .filter((p) => db.stamps.includes(p.id))
            .map((p) => link(url("detail", p.id), p.name))
            .join("") || "还没有打卡"
        }<section><h2>我的留言</h2>${notes(db.notes)}</section>`
      : "请使用学生账号登录。" + link("login.html", "登录");
  if (page === "tour")
    main.innerHTML = `<h1>一日行程</h1><p>按时间串起上课、午餐、自习与夜跑。点击地点核对入口。</p><div class="grid">${[2, 4, 1, 3].map((n, i) => (place(n)?.on ? `<div><h2>${["08:00", "11:40", "14:00", "18:30"][i]}　${db.stamps.includes(n) && student ? "已打卡" : ""}</h2>${card(place(n))}</div>` : "")).join("") || "行程地点暂未开放"}</div>`;
}
