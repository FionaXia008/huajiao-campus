let timer;
function tell(s) {
  clearTimeout(timer);
  $("output").textContent = s;
  timer = setTimeout(() => ($("output").textContent = ""), 3500);
}
function redraw() {
  save();
  render();
}
function signin() {
  location.href = url("login", id);
}
document.addEventListener("input", (e) => {
  if (e.target.type === "search") {
    q = e.target.value;
    pick = 0;
    explore();
    history.replaceState(null, "", "?" + state());
  }
});
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-do]");
  if (!el) return;
  const a = el.dataset.do,
    n = +el.dataset.id,
    p = place(n);
  if (walkAction(a, n)) return;
  if (a === "exit") {
    sessionStorage.removeItem("flowerRole");
    location.href = inZone("index");
    return;
  }
  if (["filter", "pin", "clear", "close"].includes(a)) {
    pick = a === "pin" ? n : 0;
    if (a === "filter") cat = db.cats[n - 1] || "";
    if (a === "clear") {
      onlyOpen = false;
      q = cat = "";
      $("input").value = "";
    }
    explore();
    history.replaceState(null, "", "?" + state() + "&id=" + pick);
    if (pick && page === "index") {
      const pin = $(".pin.selected"),
        pane = $(".viewport");
      if (pin && pane) {
        pane.scrollLeft = pin.offsetLeft - pane.clientWidth / 2;
        pane.scrollTop = pin.offsetTop - pane.clientHeight / 2;
      }
    }
    if (pick && page === "index" && innerWidth <= 960)
      $(
        layer !== "campus" && navigator.onLine ? ".atlas" : "aside",
      ).scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }
  if (["fav", "stamp"].includes(a) && !admin) {
    if (!student) return signin();
    const key = a === "fav" ? "fav" : "stamps";
    db[key] = toggle(db[key], id);
    redraw();
    return;
  }
  if (!admin) return;
  if (a === "edit") {
    edit = n;
    render();
    $("#point").scrollIntoView({ block: "center" });
    return;
  }
  if (a === "on") p.on = !p.on;
  if (a === "del" && confirm("删除该地点及其收藏和打卡记录？留言将保留。")) {
    if (db.itinerary) db.itinerary = db.itinerary.filter((v) => v !== n);
    db.places = db.places.filter((x) => x.id !== n);
    db.fav = db.fav.filter((x) => x !== n);
    db.stamps = db.stamps.filter((x) => x !== n);
    delete db.visits[n];
    edit = 0;
  }
  if (a === "done") db.notes.find((m) => m.key === n).done = true;
  if (a === "deleteNote" && confirm("删除此条留言？"))
    db.notes = db.notes.filter((m) => m.key !== n);
  if (a === "remove") {
    if (db.places.some((x) => x.cat === db.cats[n]))
      return tell("请先调整该分类下的地点");
    db.cats.splice(n, 1);
  }
  if (["rename", "addCat"].includes(a)) {
    const v = prompt("输入不重复的分类名，最多六字")?.trim();
    if (!v || v.length > 6 || db.cats.includes(v) || v === "全部")
      return tell("未更改，请检查类别名");
    if (a === "rename") {
      db.places.forEach((x) => {
        if (x.cat === db.cats[n]) x.cat = v;
      });
      db.cats[n] = v;
    } else db.cats.push(v);
  }
  redraw();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = Object.fromEntries(
    [...new FormData(e.target)].map(([k, v]) => [k, v.trim()]),
  );
  if (e.target.id === "login") {
    if (
      !/^[a-zA-Z]{4,16}$/.test(d.user) ||
      !/^(?=.*\d)(?=.*[a-zA-Z])[a-zA-Z\d]{8,20}$/.test(d.pwd)
    )
      return tell("账号 4–16 位字母，密码 8–20 位含字母和数字");
    if (
      !(
        (d.user === "admin" && d.pwd === "Garden26") ||
        (d.user === "student" && d.pwd === "Campus26")
      )
    )
      return tell("账号或密码错误");
    sessionStorage.flowerRole = d.user;
    location.href =
      d.user === "admin"
        ? inZone("admin")
        : id
          ? url("detail", id)
          : inZone("mine");
    return;
  }
  if (e.target.id === "note") {
    if (!student) return signin();
    if (!d.body || d.body.length > 160) return tell("留言须为 1–160 字");
    db.notes.unshift({
      key: Date.now(),
      id,
      name: place(id).name,
      body: d.body,
      date: new Date().toLocaleDateString(),
      done: false,
    });
  }
  if (e.target.id === "point" && admin) {
    if (Object.values(d).some((v) => !v)) return tell("请填写全部内容");
    d.x = Number(d.x);
    d.y = Number(d.y);
    d.img = Number(d.img);
    if (!(d.x >= 4 && d.x <= 96 && d.y >= 4 && d.y <= 96))
      return tell("横坐标 4–96，纵坐标 4–96，须为数字");
    if (
      db.places.some(
        (p) =>
          p.id !== edit &&
          (p.name === d.name ||
            (Math.abs(p.x - d.x) < 8 && Math.abs(p.y - d.y) < 6)),
      )
    )
      return tell("名称重复或距离其他标记太近");
    if (edit) {
      const old = place(edit);
      if (old.x !== d.x || old.y !== d.y) delete old.node;
      Object.assign(old, d);
    } else
      db.places.push({
        ...d,
        id:
          Math.max(
            0,
            ...db.places.map((p) => p.id),
            ...db.notes.map((m) => m.id),
          ) + 1,
        on: true,
      });
    edit = 0;
  }
  redraw();
  tell("保存成功");
});
render();
addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
