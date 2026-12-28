// 画面が描かれる前に、明暗テーマとデザイン案を決める（<head> で同期的に読み込む）
(function () {
  var root = document.documentElement;
  var isProduction = /^(brawl-lexie\.vercel\.app|brawl-lexie\.lexievoice\.workers\.dev)$/.test(location.hostname);

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  // 標準は白。以前に自分でダークを選んだ人だけダークのまま
  root.dataset.theme = read("theme") === "dark" ? "dark" : "light";

  if (isProduction) return;

  // ここから下はテストURLだけ：アクセス解析に自分たちの確認を混ぜない
  window["ga-disable-G-G58S8NL2BQ"] = true;

  // 3案の切り替え。?design=b のようにURLでも指定できる
  var NAMES = { a: "A しろ", b: "B きいろ", c: "C こん" };
  var asked = new URLSearchParams(location.search).get("design");
  var current = NAMES[asked] ? asked : read("burohon_design");
  if (!NAMES[current]) current = "b"; // 12-28 オーナーの仮決定
  root.dataset.design = current;
  save("burohon_design", current);

  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.createElement("div");
    bar.id = "design-switch";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "デザイン案の切り替え（テスト用）");
    Object.keys(NAMES).forEach(function (key) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = NAMES[key];
      button.setAttribute("aria-pressed", String(key === current));
      button.onclick = function () {
        current = key;
        root.dataset.design = key;
        save("burohon_design", key);
        bar.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === button));
        });
      };
      bar.appendChild(button);
    });
    document.body.appendChild(bar);
  });
})();
