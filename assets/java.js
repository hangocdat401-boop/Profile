const TRACK = {
  src: "assets/LAVIEM.mp3",
  title: "Rồi cũng ổn thôi (LAVIEM)",
  artist: "HNDat Profile",
  offset: 0, // Dương (+): chữ chạy chậm lại; Âm (-): chữ chạy nhanh hơn (đơn vị: giây)
  lrc: `[00:00.00]♪♪♪
[00:14.00]Trái tim anh chẳng còn cần thiết nữa
[00:16.00]Nói chi đến đây cũng thừa
[00:18.00]Rượu vang pha với cơm mưa
[00:20.50]Hàng trăm lý do cũng chẳng thể cứu vãn
[00:23.00]Biết sao hết cho vừa
[00:24.50]Lòng nhau mới thấu đây em 💔
[00:27.00]Dệt hàng triệu vết thương
[00:28.50]Tự vùi mình trước gương
[00:30.50]Nhìn một người đã từng thương sao nay xa lạ đến bất thường (Oh)
[00:33.50]Cố gắng cũng chỉ bằng không, nước mắt ngược dòng
[00:37.50]Chảy ngược tận sâu bên trong nghẹn đắng nơi lồng ngực
[00:41.50]Ta chia tay (Ta), vì sao em ơi? (Vì sao, nói đi?)😣
[00:44.00]Điều này anh muốn hỏi lâu rồi (Điều thật lòng anh muốn nói)
[00:46.50]Những khung trời kỷ niệm vỡ đôi
[00:50.00]Có phải vì một câu anh đã lỡ lời? (CAPTAIN BOY bay tới đây, yeah)
[00:54.00]Sau đêm nay (Sau đêm nay), tự ta cho ta (Tự ta cho ta)
[00:57.00]Em và anh một đoạn kết mới
[01:00.01]Dù rằng mình còn yêu nhau rất nhiều đấy
[01:01.00]Nhưng để ở lại thì anh nghĩ là không
[01:06.50]Và sau những cảm xúc nhất thời
[01:11.00]Người bên em giờ này chẳng còn là anh
[01:14.00]Gửi lại quá khứ cung đàn đã vỡ
[01:17.00]Vì những vấn vương ấy chưa kịp thành lời
[01:20.00]Trái tim anh chẳng còn cần thiết nữa, nói chi đến anh cũng thừa
[01:24.00]Rượu vang pha với cơn mưa
[01:26.50]Hàng trăm lý do cũng chẳng thể cứu vãn
[01:28.50]Biết sao hết cho vừa lòng nhau mới thấu đây em
[01:33.00]Dệt hàng triệu vết thương (Thương), tự vùi mình trước gương (Gương)
[01:36.50]Nhìn một người đã từng thương sao nay xa lạ đến bất thường
[01:40.00]Cố gắng cũng chỉ bằng không, nước mắt ngược dòng
[01:44.50]Chảy ngược tận sâu bên trong nghẹn đắng nơi lồng ngực
[01:46.50]♪♪♪`
};

const $ = id => document.getElementById(id);
const au = new Audio(TRACK.src);
au.preload = "auto";
au.loop = true;
au.volume = 0.7;

let lines = [], idx = -1, synced = false, userScrolling = false, scrollTimer = null, rafId = null;
const fmt = s => isFinite(s) ? Math.floor(s/60) + ":" + String(Math.floor(s%60)).padStart(2,"0") : "0:00";

$("title").textContent = TRACK.title;
$("artist").textContent = TRACK.artist;

/* lượt xem */
try {
  const n = (+localStorage.getItem("hn_views") || 0) + 1;
  localStorage.setItem("hn_views", n);
  $("views").textContent = n;
} catch(e){}

au.onerror = () => {
  $("err").textContent = "Không tải được nhạc (" + TRACK.src + ")";
};
au.oncanplay = () => {
  $("err").textContent = "";
};

function startLoop(){
  stopLoop();
  const tick = () => {
    syncLyrics();
    if (!au.paused) rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

function stopLoop(){
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

/* click vào màn hình -> mở card & tự động phát nhạc */
$("enter").onclick = () => {
  $("enter").classList.add("hide");
  $("card").classList.add("show");
  au.play().catch(() => {
    $("err").textContent = "Nhấn ▶ để bắt đầu phát nhạc";
  });
};

/* điều khiển phát nhạc */
$("play").onclick = () => au.paused ? au.play().catch(() => {}) : au.pause();
au.onplay = () => {
  $("play").textContent = "⏸";
  startLoop();
};
au.onpause = () => {
  $("play").textContent = "▶";
  stopLoop();
  syncLyrics();
};
au.onloadedmetadata = () => $("dur").textContent = fmt(au.duration);
$("seek").oninput = e => { if (au.duration) au.currentTime = e.target.value / 1000 * au.duration; };
$("vol").oninput = e => au.volume = e.target.value / 100;

/* tạm nhường khi người dùng tự cuộn khung lyric */
const pauseAutoScroll = () => {
  userScrolling = true;
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => {
    userScrolling = false;
    idx = -1;
    syncLyrics();
  }, 2500);
};
$("lyrics").addEventListener("wheel", pauseAutoScroll, { passive: true });
$("lyrics").addEventListener("touchmove", pauseAutoScroll, { passive: true });

/* hiển thị & chạy lyric */
function loadLrc(text){
  const out = [], re = /\[(\d+):(\d+(?:\.\d+)?)\]/g;
  synced = false;
  text.split(/\r?\n/).forEach(raw => {
    const stamps = [...raw.matchAll(re)];
    const txt = raw.replace(re, "").trim();
    if (stamps.length){
      synced = true;
      stamps.forEach(m => out.push({ t: (+m[1])*60 + parseFloat(m[2]), s: txt }));
    } else if (txt && !/^\[[a-z]+:/i.test(txt)) {
      out.push({ t: null, s: txt });
    }
  });
  if (synced) out.sort((a,b) => a.t - b.t);
  lines = out;
  idx = -1;
  const box = $("lyrics");
  box.innerHTML = "";
  lines.forEach(l => {
    const p = document.createElement("p");
    p.textContent = l.s || "♪";
    if (synced && l.t !== null) {
      p.onclick = () => {
        userScrolling = false;
        au.currentTime = l.t;
        if (au.paused) au.play().catch(() => {});
        else { idx = -1; syncLyrics(); }
      };
    }
    box.appendChild(p);
  });
}
loadLrc(TRACK.lrc);

function scrollToLine(index){
  const box = $("lyrics");
  const ps = box.children;
  if (index < 0 || !ps[index]) {
    box.scrollTop = 0;
    return;
  }
  const p = ps[index];
  const centerOffset = p.offsetTop + p.clientHeight / 2 - box.clientHeight / 2;
  box.scrollTop = Math.max(0, centerOffset);
}

function syncLyrics(){
  const cur = au.currentTime;
  $("cur").textContent = fmt(cur);
  if (au.duration) $("seek").value = cur / au.duration * 1000;
  if (!synced || !lines.length) return;

  const tNow = cur + (TRACK.offset || 0);
  let i = -1;
  for (let k = 0; k < lines.length; k++){
    if (lines[k].t <= tNow + 0.05) i = k;
    else break;
  }
  if (i === idx) return;
  idx = i;

  const box = $("lyrics");
  const ps = box.children;
  for (let k = 0; k < ps.length; k++) ps[k].classList.toggle("on", k === i);

  if (!userScrolling) {
    scrollToLine(i);
  }
}

au.addEventListener("seeking", () => { idx = -1; });
au.addEventListener("seeked", () => { idx = -1; syncLyrics(); });
au.addEventListener("timeupdate", syncLyrics);