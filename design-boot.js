// 画面が描かれる前に、ダーク（紺）かホワイトかを決める（<head> で同期的に読み込む）
(function () {
  var theme = null;
  try { theme = localStorage.getItem("theme"); } catch (e) {}
  // 標準はダーク。以前に自分でホワイトを選んだ人だけホワイトのまま
  document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";

  // テストURLでは、アクセス解析に自分たちの確認を混ぜない
  if (!/^(brawl-lexie\.vercel\.app|brawl-lexie\.lexievoice\.workers\.dev)$/.test(location.hostname)) {
    window["ga-disable-G-G58S8NL2BQ"] = true;
  }
})();
