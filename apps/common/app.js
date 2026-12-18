// 마스터 영어 공용 화면: 왼쪽 목록 + 오른쪽 내용 (영상 시리즈 · 레슨 공용)
// 각 앱 index.html 에 window.APP = {key,title,sub,icon,home,color,listName,credit} 를 두고 이 파일을 부른다.
// 데이터: index.json {intro:{lead,about,tips?}, items:[{no,title,ko,group,level,vid}]}, items/NNN.json
(() => {
const A = window.APP, $ = id => document.getElementById(id);
document.documentElement.style.setProperty("--c", A.color || "#2F6B57");
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(A.key + "." + k, v); return localStorage.getItem(A.key + "." + k); } catch(e) { return null; } };
const pad = n => String(n).padStart(3, "0");
document.title = A.title + " · 마스터 영어";
document.body.innerHTML = `
<header class="top">
  <a class="home" href="${A.home}">🏠 홈</a>
  <h1>${A.icon || ""} ${esc(A.title)}<small>${esc(A.sub || "")}</small></h1>
  <span class="sp"></span>
  <button class="menu-btn" id="menuBtn">📋 ${esc(A.listName || "목록")}</button>
</header>
<div class="main">
  <nav class="side" aria-label="목록">
    <input class="search" id="q" type="search" placeholder="찾기">
    <p class="count" id="count"></p>
    <div id="list"></div>
  </nav>
  <main class="read" id="read"><article class="page" id="page"><p class="loading">불러오는 중…</p></article></main>
</div>`;
if (store("noko")) document.body.classList.add("noko");
const seen = new Set((store("seen") || "").split(",").filter(Boolean));
let D = null, cur = -1;

// 읽어 주기 (브라우저 음성)
let voice = null;
const pickVoice = () => { const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)/i.test(v.lang)); voice = vs.find(v => /en-US/i.test(v.lang) && /Google|Natural|Samantha|Aria|Jenny/i.test(v.name)) || vs.find(v => /en-US/i.test(v.lang)) || vs[0] || null; };
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const speak = (text, rate = 0.9) => new Promise(res => {
  if (!("speechSynthesis" in window)) return res();
  const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; if (voice) u.voice = voice; u.rate = rate;
  u.onend = u.onerror = () => res(); speechSynthesis.speak(u);
});
const sayBtn = t => `<button class="say" data-say="${esc(t)}" title="듣기">🔊</button>`;

fetch("index.json").then(r => r.json()).then(d => {
  D = d; drawList();
  const i = hashIdx();
  if (i !== null) open(Math.max(0, i)); else home();
});

function drawList(){
  const q = $("q").value.trim().toLowerCase();
  const rows = D.items.map((s, i) => [s, i]).filter(([s]) => !q || [s.title, s.ko, s.group, s.level].join(" ").toLowerCase().includes(q));
  $("count").textContent = q ? `${rows.length}개 찾음` : `모두 ${D.items.length}개`;
  let g = null, html = "";
  for (const [s, i] of rows) {
    if (s.group && s.group !== g && !q) { if (g !== null) html += "</ol>"; html += `<h4>${esc(s.group)}</h4><ol>`; g = s.group; }
    else if (g === null && !html) html += "<ol>";
    html += `<li><a href="#${s.no}" data-i="${i}" class="${i === cur ? "on" : ""} ${seen.has(String(s.no)) ? "seen" : ""}">
      <span class="n">${s.no}</span><span class="tt">${esc(s.ko || s.title)}</span><span class="au">${esc(s.ko ? s.title : (s.level || ""))}</span></a></li>`;
  }
  $("list").innerHTML = html + "</ol>";
}
$("q").addEventListener("input", drawList);
$("list").addEventListener("click", e => { const a = e.target.closest("a[data-i]"); if (!a) return; e.preventDefault(); open(+a.dataset.i); document.body.classList.remove("list"); });
$("menuBtn").onclick = () => document.body.classList.toggle("list");
// 주소 끝 #12 → 12번, #g:CNN → 소제목에 CNN이 든 묶음의 첫 항목 (없으면 null)
function hashIdx() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return null;
  if (h.startsWith("g:")) { const k = h.slice(2).toLowerCase(); return D.items.findIndex(s => (s.group || "").toLowerCase().includes(k)); }
  return +h ? D.items.findIndex(s => s.no === +h) : null;
}
addEventListener("hashchange", () => { const i = hashIdx(); if (i === null) { cur = -1; drawList(); home(); return; } if (i >= 0 && i !== cur) open(i); });

function home(){
  const I = D.intro || {};
  const thumbs = D.items.some(s => s.vid);
  $("page").innerHTML = `
    <p class="meta">${esc(A.sub || "")}</p>
    <h2>${A.icon || ""} ${esc(A.title)}</h2>
    ${I.lead ? `<p class="by">${esc(I.lead)}</p>` : ""}
    ${I.about ? `<section><h3>📖 이렇게 공부해요</h3><p class="about">${md(I.about)}</p></section>` : ""}
    <div class="cards">${D.items.map((s, i) => `<a class="card" data-i="${i}">${thumbs && s.vid ? `<img loading="lazy" src="https://i.ytimg.com/vi/${s.vid}/mqdefault.jpg" alt="">` : ""}
      <b>${s.no}. ${esc(s.ko || s.title)}</b><span>${esc([s.ko ? s.title : "", s.group, s.level].filter(Boolean).join(" · "))}</span></a>`).join("")}</div>
    ${A.credit ? `<p class="credit">${esc(A.credit)}</p>` : ""}`;
  $("read").scrollTop = 0;
}

const blocks = {
  text: b => `<section>${b.h ? `<h3>${esc(b.h)}</h3>` : ""}<p class="about">${md(b.body)}</p></section>`,
  tip: b => `<section><div class="tip">${b.h ? `<b>${esc(b.h)}</b>\n` : ""}${md(b.body)}</div></section>`,
  video: b => `<section>${b.h ? `<h3>${esc(b.h)}</h3>` : ""}${yt(b.vid, b.title, b.start)}${b.note ? `<p class="about">${md(b.note)}</p>` : ""}</section>`,
  examples: b => `<section><h3>${esc(b.h || "💬 예문")}</h3>${(b.items || []).map((x, k) => `<div class="ex">
      <p class="en"><span class="num">${k + 1}</span>${esc(x.en)} ${sayBtn(x.en)}</p><p class="ko">${esc(x.ko)}</p>
      ${x.note ? `<p class="note">${md(x.note)}</p>` : ""}
      ${(x.ex || []).length ? `<ul>${x.ex.map(e => `<li><b>${esc(e.en)}</b> ${sayBtn(e.en)}<span>${esc(e.ko)}</span></li>`).join("")}</ul>` : ""}</div>`).join("")}</section>`,
  dialogue: (b, bi) => `<section><h3>${esc(b.h || "🗣️ 대화")}</h3>
      <div class="tools"><button class="sbtn" data-play="${bi}">▶ 대화 듣기</button><button class="sbtn" data-shadow="${bi}">🔁 따라 말하기</button><button class="sbtn" data-ko>한국어 ${document.body.classList.contains("noko") ? "보기" : "숨기기"}</button></div>
      ${b.note ? `<p class="about" style="font-size:14.5px;color:var(--ink-2)">${md(b.note)}</p>` : ""}
      <div data-dl="${bi}">${(b.lines || []).map(l => `<div class="dl"><div class="who">${esc(l.s)}</div><div><p class="en">${esc(l.en)} ${sayBtn(l.en)}</p><p class="ko">${esc(l.ko)}</p></div></div>`).join("")}</div></section>`,
  passage: b => `<section><h3>${esc(b.h || "📖 본문")}</h3><div class="tools"><button class="sbtn" data-ko>한국어 ${document.body.classList.contains("noko") ? "보기" : "숨기기"}</button></div>
      ${(b.paras || []).map(p => `<div class="para"><p class="en">${esc(p.en)} ${sayBtn(p.en)}</p>${p.ko ? `<p class="ko">${esc(p.ko)}</p>` : ""}</div>`).join("")}${b.source ? `<p class="credit">${esc(b.source)}</p>` : ""}</section>`,
  vocab: b => `<section><h3>${esc(b.h || "📒 낱말")}</h3><ul class="voc">${(b.items || []).map(v => `<li><b>${esc(v.w)}</b>${esc(v.ko)}${v.ex ? `<small>${esc(v.ex)}</small>` : ""}</li>`).join("")}</ul></section>`,
  table: b => `<section>${b.h ? `<h3>${esc(b.h)}</h3>` : ""}<table class="tbl">${(b.rows || []).map((r, k) => `<tr>${r.map(c => k ? `<td>${md(c)}</td>` : `<th>${esc(c)}</th>`).join("")}</tr>`).join("")}</table>${b.note ? `<p class="about" style="margin-top:10px">${md(b.note)}</p>` : ""}</section>`,
  quiz: b => `<section><h3>${esc(b.h || "✅ 확인 문제")}</h3>${(b.items || []).map(q => `<div class="q" data-a="${esc(q.a)}">
      <p>${md(q.q)}</p>${(q.choices || []).length ? `<div class="ch">${q.choices.map((c, k) => `<button data-k="${k}">${String.fromCharCode(9312 + k)} ${esc(c)}</button>`).join("")}</div>` : `<button class="sbtn" data-show>정답 보기</button>`}
      <div class="ans">${(q.choices || []).length ? `정답: ${String.fromCharCode(9312 + +q.a)} ` : `정답: ${esc(q.a)}`}${q.ex ? `\n${md(q.ex)}` : ""}</div></div>`).join("")}</section>`,
  write: (b, bi, it) => { const k = `w${it.no}_${bi}`; const v = store(k) || "";
    return `<section class="wr" data-wr="${k}"><h3>${esc(b.h || "✍️ 직접 써 보기")}</h3><p class="about">${md(b.prompt)}</p>
      ${(b.tips || []).length ? `<ul class="pts" style="margin-bottom:10px">${b.tips.map(t => `<li>${md(t)}</li>`).join("")}</ul>` : ""}
      <textarea placeholder="여기에 영어로 써 보세요. 쓴 글은 이 기기에 저장돼요.">${esc(v)}</textarea><p class="wc">${v.trim() ? v.trim().split(/\s+/).length : 0} 단어</p>
      ${b.model ? `<button class="sbtn" data-model>모범 답안 보기</button><div class="model"><div class="tip"><b>모범 답안</b>\n${esc(b.model.en)}${b.model.ko ? `\n\n${esc(b.model.ko)}` : ""}</div></div>` : ""}</section>`; },
  points: b => `<section><h3>${esc(b.h || "📌 핵심")}</h3><ul class="pts">${(b.items || []).map(t => `<li>${md(t)}</li>`).join("")}</ul></section>`,
};
const yt = (vid, title, start) => `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${vid}?rel=0${start ? "&start=" + start : ""}" title="${esc(title || "")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
  <p class="ytlink"><span>▶ ${esc(title || "")}</span><a href="https://www.youtube.com/watch?v=${vid}${start ? "&t=" + start : ""}" target="_blank" rel="noopener">YouTube에서 보기 ↗</a></p>`;

async function open(i){
  cur = i; const s = D.items[i];
  history.replaceState(null, "", "#" + s.no); store("last", s.no);
  seen.add(String(s.no)); store("seen", [...seen].join(","));
  document.title = (s.ko || s.title) + " · " + A.title;
  drawList(); const on = document.querySelector(".side a.on"); if (on) on.scrollIntoView({block: "nearest"});
  $("page").innerHTML = `<p class="loading">불러오는 중…</p>`;
  const n = await fetch(`items/${pad(s.no)}.json`).then(r => r.json()).catch(() => ({}));
  if (cur !== i) return;
  n.no = s.no;
  const vid = n.vid || s.vid;
  const B = [];
  if (n.about) B.push({t: "text", h: n.aboutH || "📖 소개", body: n.about});
  if ((n.points || []).length) B.push({t: "points", h: "📌 핵심 내용", items: n.points});
  if ((n.expressions || []).length) B.push({t: "examples", h: `💬 표현 해설 (${n.expressions.length})`, items: n.expressions});
  B.push(...(n.blocks || []));
  if ((n.vocab || []).length) B.push({t: "vocab", h: "📒 중요 낱말", items: n.vocab});
  if ((n.quiz || []).length) B.push({t: "quiz", items: n.quiz});
  if ((n.talk || []).length) B.push({t: "points", h: "🗣️ 생각해 보고 말해 봐요", items: n.talk});
  $("page").innerHTML = `
    <p class="meta">${s.no}번${s.group ? " · " + esc(s.group) : ""}</p>
    <h2>${esc(n.title || s.title)}</h2>
    <p class="by">${esc(n.ko || s.ko || "")}</p>
    ${[s.level, n.speaker, n.ch, n.len].filter(Boolean).map(c => `<span class="chip">${esc(c)}</span>`).join("")}
    ${vid ? yt(vid, n.vtitle || s.title, n.start) : ""}
    ${B.map((b, bi) => (blocks[b.t] || blocks.text)(b, bi, n)).join("")}
    <div class="navs">${i > 0 ? `<button data-i="${i - 1}">◀ ${esc(D.items[i - 1].ko || D.items[i - 1].title)}</button>` : ""}${i < D.items.length - 1 ? `<button data-i="${i + 1}">${esc(D.items[i + 1].ko || D.items[i + 1].title)} ▶</button>` : ""}</div>
    ${A.credit ? `<p class="credit">${esc(A.credit)}</p>` : ""}`;
  $("page")._blocks = B;
  $("read").scrollTop = 0;
}

let stop = false;
async function runDialogue(bi, shadow, btn){
  const B = $("page")._blocks[bi]; const box = document.querySelector(`[data-dl="${bi}"]`).children;
  speechSynthesis.cancel(); stop = false; btn.classList.add("on");
  for (let k = 0; k < B.lines.length && !stop; k++) {
    [...box].forEach(x => x.classList.remove("cur")); box[k].classList.add("cur"); box[k].scrollIntoView({block: "center", behavior: "smooth"});
    await speak(B.lines[k].en);
    if (shadow) await new Promise(r => setTimeout(r, Math.max(1800, B.lines[k].en.split(" ").length * 450)));
  }
  [...box].forEach(x => x.classList.remove("cur")); btn.classList.remove("on");
}
$("page").addEventListener("click", e => {
  const t = e.target;
  const c = t.closest(".card[data-i]"); if (c) { open(+c.dataset.i); return; }
  const nb = t.closest(".navs button[data-i]"); if (nb) { open(+nb.dataset.i); return; }
  const sy = t.closest("[data-say]"); if (sy) { speechSynthesis.cancel(); speak(sy.dataset.say); return; }
  const pl = t.closest("[data-play],[data-shadow]"); if (pl) { if (pl.classList.contains("on")) { stop = true; speechSynthesis.cancel(); return; } runDialogue(+(pl.dataset.play ?? pl.dataset.shadow), "shadow" in pl.dataset, pl); return; }
  if (t.closest("[data-ko]")) { document.body.classList.toggle("noko"); const no = document.body.classList.contains("noko"); store("noko", no ? "1" : ""); document.querySelectorAll("[data-ko]").forEach(b => b.textContent = "한국어 " + (no ? "보기" : "숨기기")); return; }
  const ch = t.closest(".q .ch button"); if (ch) { const q = ch.closest(".q"); const ok = ch.dataset.k === q.dataset.a; ch.classList.add(ok ? "ok" : "no"); if (ok) q.classList.add("show"); else if (q.querySelectorAll(".no").length >= 1) q.classList.add("show"); return; }
  const sh = t.closest("[data-show]"); if (sh) { sh.closest(".q").classList.toggle("show"); return; }
  const mo = t.closest("[data-model]"); if (mo) { mo.closest(".wr").classList.toggle("show"); return; }
});
$("page").addEventListener("input", e => { const w = e.target.closest(".wr"); if (!w) return; const v = e.target.value; store(w.dataset.wr, v); w.querySelector(".wc").textContent = (v.trim() ? v.trim().split(/\s+/).length : 0) + " 단어"; });
})();
