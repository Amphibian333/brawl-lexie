// 韓国語ページ（/ko/ と /ko/brawler/<id>/）を生成するスクリプト
// 実行: node generate-ko-pages.js （generate-pages.js からも呼ばれるので、普段はそちらだけでよい）
//
// 仕組み:
//   data/brawlers/<id>.json（英語原文・音声）＋ data/i18n/ko/<id>.json（韓国語訳）→ ko/brawler/<id>/index.html
//   韓国語訳が全セリフそろったキャラだけページを作る（途中のページは出さない）。
//   日本語のデータ・ページ・app.js には手を加えない（日本語版を壊さないため）。

const fs = require("fs");
const path = require("path");

const SITE = "https://brawl-lexie.vercel.app";
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data", "brawlers");
const KO_DIR = path.join(ROOT, "data", "i18n", "ko");
const OUT_DIR = path.join(ROOT, "ko");
const GA_ID = "G-G58S8NL2BQ";
const LANG_LABEL = { fr: "프랑스어", es: "스페인어", ko: "한국어", ja: "일본어", pt: "포르투갈어", ar: "아랍어" };

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const stripTags = (s) => String(s ?? "").replace(/<[^>]*>/g, "");

// セリフの言語を推定する（lang 指定が無ければ文字種で判定。英語と混ざっていれば mixed）
function detectLang(v) {
  if (v.lang) return { lang: v.lang, mixed: false };
  const q = stripTags(v.quote).replace(/\([^)]*\)/g, "");
  let lang = "en";
  if (/[\uac00-\ud7a3]/.test(q)) lang = "ko";
  else if (/[\u0600-\u06ff]/.test(q)) lang = "ar";
  else if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(q)) lang = "ja";
  const mixed = lang !== "en" && /[A-Za-z]{2,}/.test(q);
  return { lang, mixed };
}

// 韓国語訳が全セリフそろっているキャラを返す（日本語ページの hreflang とサイトマップでも使う）
function loadKo() {
  const names = JSON.parse(fs.readFileSync(path.join(KO_DIR, "names.json"), "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "brawlers-index.json"), "utf8"));
  const ready = [];
  const partial = [];
  for (const b of index) {
    const id = b.fileId;
    const koPath = path.join(KO_DIR, `${id}.json`);
    if (!fs.existsSync(koPath)) continue;
    const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${id}.json`), "utf8"));
    const vls = data.voicelines || [];
    const ko = JSON.parse(fs.readFileSync(koPath, "utf8")).voicelines || {};
    const missing = vls.filter((v) => !ko[v.id]).map((v) => v.id);
    const item = { id, data, vls, ko, koName: names[id] || data.nameEn, iconUrl: b.iconUrl };
    if (vls.length && missing.length === 0) ready.push(item);
    else partial.push({ id, missing: missing.length, total: vls.length });
  }
  return { ready, partial, names };
}

// どのページにも入る head の共通部分（GA4・ファビコン・見た目）
function headCommon({ title, desc, url, jaUrl }) {
  return `<meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/design-boot.js"></script>
    <script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag() { dataLayer.push(arguments); }
      gtag("js", new Date());
      gtag("config", "${GA_ID}", { content_group: "ko" });
    </script>
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="ko" href="${url}" />
    <link rel="alternate" hreflang="ja" href="${jaUrl}" />
    <link rel="alternate" hreflang="x-default" href="${jaUrl}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="BUROHON (비공식)" />
    <meta property="og:locale" content="ko_KR" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/ogp-burohon-ko.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${SITE}/ogp-burohon-ko.png" />
    <link rel="icon" type="image/png" href="/favicon-96x96.png?v=3" sizes="96x96" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=3" />
    <link rel="stylesheet" href="/burohon-ko.css" />`;
}

// 非公式であることの表示（Supercell ファンコンテンツポリシー）
const FOOTER = `<footer>
      <p>이 콘텐츠는 비공식 팬 콘텐츠이며 Supercell의 승인을 받지 않았습니다. 자세한 내용은 Supercell 팬 콘텐츠 정책을 참고하세요(<a href="https://www.supercell.com/fan-content-policy" target="_blank" rel="noopener">www.supercell.com/fan-content-policy</a>).</p>
      <p>This content is not affiliated with, endorsed, sponsored, or specifically approved by Supercell and Supercell is not responsible for it.</p>
      <p>대사 출처: <a href="https://brawlstars.fandom.com/wiki/Brawl_Stars_Wiki" target="_blank" rel="noopener">Brawl Stars Wiki (Fandom)</a> · 캐릭터 저작권: © Supercell · 번역: BUROHON(ぶろほん)</p>
    </footer>`;

// ボタンのアイコン（ui-icons.svg）
const icon = (name) => `<svg class="ic" aria-hidden="true"><use href="/ui-icons.svg#${name}"></use></svg>`;

// ヘッダー（ロゴ・日本語版へのリンク・ダークとホワイトの切り替え）
const header = (jaPath) => `<header>
      <div class="bar">
        <a class="logo" href="/ko/"><img src="/logo-burohon-en.svg" alt="BUROHON 브롤스타즈 비공식 번역 사이트" width="158" height="39" /></a>
        <div class="tools">
          <a href="${jaPath}" hreflang="ja" lang="ja">日本語</a>
          <button class="theme" type="button"></button>
        </div>
      </div>
    </header>`;

// 明暗の切り替え。選んだ方は日本語版と共通で残る（localStorage の theme）
const THEME = `<script>
      (function () {
        var root = document.documentElement, btn = document.querySelector(".theme");
        function draw() {
          var dark = root.dataset.theme !== "light";
          btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="/ui-icons.svg#' + (dark ? "sun" : "moon") + '"></use></svg><span>' + (dark ? "화이트" : "다크") + "</span>";
        }
        btn.addEventListener("click", function () {
          root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
          try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
          draw();
        });
        draw();
      })();
    </script>`;

// 再生ボタンの動き（同時に1つだけ鳴らす）
const PLAYER = `<script>
      (function () {
        var cur = null, curBtn = null;
        // 音声ファイルが無いときは「음성 준비 중」（音声準備中）と表示する
        function set(btn, on) {
          btn.classList.toggle("playing", on);
          btn.querySelector("use").setAttribute("href", "/ui-icons.svg#" + (on ? "stop" : "play"));
          btn.querySelector("span").textContent = on ? "정지" : "듣기";
          btn.setAttribute("aria-label", btn.getAttribute("aria-label").replace(/(듣기|정지)$/, on ? "정지" : "듣기"));
        }
        function fail(btn) {
          set(btn, false);
          btn.classList.add("na");
          btn.setAttribute("aria-label", "음성 준비 중");
          var li = btn.closest("li");
          if (li && !li.querySelector(".na-note")) {
            var s = document.createElement("span");
            s.className = "na-note";
            s.textContent = "음성 준비 중";
            (li.querySelector("p.ko") || li).appendChild(s);
          }
          if (curBtn === btn) { cur = null; curBtn = null; }
        }
        document.addEventListener("click", function (e) {
          var btn = e.target.closest(".play");
          if (!btn) return;
          if (cur) { cur.pause(); if (curBtn) set(curBtn, false); }
          if (curBtn === btn) { cur = null; curBtn = null; return; }
          cur = new Audio(btn.getAttribute("data-src"));
          curBtn = btn;
          set(btn, true);
          cur.onended = function () { set(btn, false); cur = null; curBtn = null; };
          cur.onerror = function () { fail(btn); };
          cur.play().catch(function (err) {
            if (err && err.name === "NotAllowedError") set(btn, false);
            else if (!err || err.name !== "AbortError") fail(btn);
          });
          if (window.gtag) gtag("event", "ko_play", { voiceline_id: btn.getAttribute("data-id") });
        });
      })();
    </script>`;

// キャラ1体分の韓国語ページ
function buildBrawlerPage(item, others) {
  const { id, data, vls, ko, koName, iconUrl } = item;
  const en = data.nameEn;
  const url = `${SITE}/ko/brawler/${id}/`;
  const jaUrl = `${SITE}/brawler/${id}/`;
  const quoteLine = vls.find((v) => v.quote === data.quote) || vls[0];
  const title = `${koName}(${en}) 대사 모음·한국어 번역｜브롤스타즈 영어 보이스 - BUROHON(비공식)`;
  const desc = `브롤스타즈 ${koName}(${en})의 영어 대사 ${vls.length}개를 음성 재생과 한국어 번역으로 소개합니다. 대표 대사 "${stripTags(quoteLine.quote)}"의 뜻도 알 수 있어요.`;
  const lines = vls
    .map((v, i) => {
      const { lang: dl, mixed } = detectLang(v);
      const lang = mixed ? "en" : dl;
      const label = dl !== "en" && LANG_LABEL[dl] ? (mixed ? `영어·${LANG_LABEL[dl]}` : LANG_LABEL[dl]) : "";
      const tag = label ? `<span class="tag">${label}</span>` : "";
      const play = v.audioUrl
        ? `<button class="play" type="button" data-src="${esc(v.audioUrl)}" data-id="${esc(v.id)}" aria-label="${i + 1}번 대사 듣기">${icon("play")}<span>듣기</span></button>`
        : "";
      return `
        <li>
          ${play}
          <div>
            <span class="num">${i + 1}</span>
            <p class="en" lang="${esc(lang)}">${esc(stripTags(v.quote))}${tag}</p>
            <p class="ko">${esc(ko[v.id])}</p>
          </div>
        </li>`;
    })
    .join("");
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: desc,
    inLanguage: "ko",
    url,
    isPartOf: { "@type": "WebSite", name: "BUROHON", url: `${SITE}/ko/` },
    about: { "@type": "Thing", name: `${koName} (${en}) - 브롤스타즈` },
  };
  const otherLinks = others
    .filter((o) => o.id !== id)
    .map((o) => `<li><a href="/ko/brawler/${o.id}/">${esc(o.koName)}<small>${esc(o.data.nameEn)}</small></a></li>`)
    .join("");
  return `<!DOCTYPE html>
<html lang="ko">
  <head>
    ${headCommon({ title, desc, url, jaUrl })}
    <script type="application/ld+json">${JSON.stringify(jsonld)}</script>
  </head>
  <body>
    ${header(`/brawler/${id}/`)}
    <main>
      <div class="hero">
        ${iconUrl ? `<img src="${esc(iconUrl)}" alt="${esc(koName)}" width="72" height="72" />` : ""}
        <h1>${esc(koName)}(${esc(en)}) 영어 대사 모음 — 한국어 번역</h1>
      </div>
      <p class="intro">브롤스타즈 브롤러 <strong>${esc(koName)}</strong>(영어 이름: ${esc(en)})의 영어 보이스 대사 ${vls.length}개를 음성과 한국어 번역으로 정리했습니다. 대표 대사는 "${esc(stripTags(quoteLine.quote))}"(${esc(ko[quoteLine.id])})입니다. ‘듣기’ 버튼을 누르면 게임 속 목소리를 들을 수 있어요.</p>
      <ol class="lines">${lines}
      </ol>
      <h2>다른 브롤러의 대사</h2>
      <ul class="grid">${otherLinks}</ul>
    </main>
    ${FOOTER}
    ${THEME}
    ${PLAYER}
  </body>
</html>
`;
}

// 韓国語のトップ（/ko/）
function buildHome(ready, total) {
  const url = `${SITE}/ko/`;
  const title = "브롤스타즈 영어 대사 모음·한국어 번역 - BUROHON(비공식)";
  const desc = `브롤스타즈 브롤러들의 영어 보이스 대사를 음성 재생과 한국어 번역으로 정리한 팬 사이트입니다. 현재 ${ready.length}명의 브롤러를 볼 수 있어요.`;
  const items = ready
    .map(
      (o) => `<li><a href="/ko/brawler/${o.id}/">${o.iconUrl ? `<img src="${esc(o.iconUrl)}" alt="" width="40" height="40" loading="lazy" />` : ""}<span>${esc(o.koName)}<small>${esc(o.data.nameEn)} · 대사 ${o.vls.length}개</small></span></a></li>`
    )
    .join("\n        ");
  return `<!DOCTYPE html>
<html lang="ko">
  <head>
    ${headCommon({ title, desc, url, jaUrl: `${SITE}/` })}
  </head>
  <body>
    ${header("/")}
    <main>
      <h1>브롤스타즈 영어 대사 모음 — 한국어 번역</h1>
      <p class="intro">게임 속 브롤러들이 영어로 뭐라고 말하는지 궁금했나요? BUROHON(ぶろほん)은 브롤스타즈의 영어 보이스 대사를 음성과 함께 한국어로 번역해 둔 비공식 팬 사이트입니다. 원래 일본어 사이트로 시작했고, 지금은 한국어 번역을 차례대로 추가하고 있어요(${ready.length} / ${total}명).</p>
      <ul class="grid">
        ${items}
      </ul>
    </main>
    ${FOOTER}
    ${THEME}
  </body>
</html>
`;
}

function build() {
  const { ready, partial } = loadKo();
  const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "brawlers-index.json"), "utf8"));
  fs.mkdirSync(path.join(OUT_DIR, "brawler"), { recursive: true });
  // 前回作ったページのうち、今回そろっていないものは消す（訳の途中でページが残らないように）
  for (const d of fs.readdirSync(path.join(OUT_DIR, "brawler"))) {
    if (!ready.some((r) => r.id === d)) fs.rmSync(path.join(OUT_DIR, "brawler", d), { recursive: true, force: true });
  }
  for (const item of ready) {
    const dir = path.join(OUT_DIR, "brawler", item.id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), buildBrawlerPage(item, ready), "utf8");
  }
  fs.writeFileSync(path.join(OUT_DIR, "index.html"), buildHome(ready, index.length), "utf8");
  console.log(`韓国語ページ: ${ready.length} キャラ -> /ko/brawler/<id>/`);
  if (partial.length) {
    console.log("  ※ 訳が途中のため未生成: " + partial.map((p) => `${p.id}(${p.total - p.missing}/${p.total})`).join(", "));
  }
  return ready;
}

module.exports = { build, loadKo };
if (require.main === module) build();
