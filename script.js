/* =========================================================
   Khung code tương tác ở Hero
   1. Code tự gõ khi mở trang
   2. Bấm Run → "biên dịch" từng bước + in logo ASCII
   3. Terminal gõ lệnh được (help, about, schedule, ...)
   ========================================================= */

let currentLang = "py";
let isRunning = false;

const $ = (sel) => document.querySelector(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Chuyển tab ngôn ngữ ---------- */
function switchLang(lang, btn) {
  finishTyping(); // đang gõ dở thì hiện hết luôn

  // Đồng bộ tên đang nhập giữa các tab
  const currentName = document.querySelector(`#code-${currentLang} .student-input`).innerText;
  document.querySelectorAll(".student-input").forEach((el) => (el.innerText = currentName));

  ["py", "cpp", "js"].forEach((l) => document.getElementById(`code-${l}`).classList.add("d-none"));
  document.getElementById(`code-${lang}`).classList.remove("d-none");

  btn.parentElement.querySelectorAll(".btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  currentLang = lang;
}

function getStudentName() {
  const el = document.querySelector(`#code-${currentLang} .student-input`);
  return (el ? el.innerText.replace(/\s+/g, " ").trim() : "") || "Bạn mới";
}

/* =========================================================
   1. HIỆU ỨNG TỰ GÕ CODE
   ========================================================= */
let typing = null; // { nodes, texts, caret, done }

function startTyping() {
  const box = document.getElementById("code-py");
  if (!box || reduceMotion) return;

  const body = box.closest(".code-body");
  body.style.minHeight = body.offsetHeight + "px"; // giữ chiều cao, tránh nhảy layout

  // Lấy mọi đoạn chữ (bỏ khoảng trắng do định dạng code HTML)
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const texts = nodes.map((n) => n.textContent.replace(/\s+/g, " "));
  nodes.forEach((n) => (n.textContent = ""));

  const caret = document.createElement("span");
  caret.className = "type-caret";
  typing = { nodes, texts, caret, done: false, body, box };
  box.classList.add("is-typing");

  let i = 0, j = 0;
  const tick = () => {
    if (!typing || typing.done) return;
    if (i >= nodes.length) return finishTyping();
    const node = nodes[i];
    node.parentNode.insertBefore(caret, node.nextSibling);
    node.textContent = texts[i].slice(0, ++j);
    let delay = 16 + Math.random() * 22;
    if (j >= texts[i].length) {
      i++; j = 0;
      // dừng lâu hơn một chút khi xuống dòng
      if (nodes[i] && nodes[i].parentElement.closest("#code-py > div") !== node.parentElement.closest("#code-py > div")) delay = 160;
    }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 500);
}

function finishTyping() {
  if (!typing || typing.done) return;
  typing.done = true;
  typing.nodes.forEach((n, k) => (n.textContent = typing.texts[k]));
  typing.caret.remove();
  typing.box.classList.remove("is-typing");
  typing.body.style.minHeight = "";
  // làm nổi ô tên để mời người xem sửa
  document.querySelectorAll(".student-input").forEach((el) => {
    el.classList.remove("hint-pulse");
    void el.offsetWidth;
    el.classList.add("hint-pulse");
  });
}

/* =========================================================
   TERMINAL: hàm in dòng
   ========================================================= */
const termOut = () => document.getElementById("terminal-output");

function tprint(html = "", cls = "") {
  const line = document.createElement("div");
  if (cls) line.className = cls;
  line.innerHTML = html;
  termOut().appendChild(line);
  termOut().scrollTop = termOut().scrollHeight;
  return line;
}

function clearTerminal() {
  termOut().innerHTML = "";
}

/* ---------- Logo ASCII "CLB TIN HOC" (font tự vẽ 5 dòng) ---------- */
const FONT = {
  C: [" ████", "█    ", "█    ", "█    ", " ████"],
  L: ["█    ", "█    ", "█    ", "█    ", "█████"],
  B: ["████ ", "█   █", "████ ", "█   █", "████ "],
  T: ["█████", "  █  ", "  █  ", "  █  ", "  █  "],
  I: ["███", " █ ", " █ ", " █ ", "███"],
  N: ["█   █", "██  █", "█ █ █", "█  ██", "█   █"],
  H: ["█   █", "█   █", "█████", "█   █", "█   █"],
  O: [" ███ ", "█   █", "█   █", "█   █", " ███ "],
  " ": ["  ", "  ", "  ", "  ", "  "],
};
// Vẽ chữ thành các ô pixel bằng SVG (sắc nét, không phụ thuộc font)
function asciiArt(text) {
  const rows = ["", "", "", "", ""];
  [...text].forEach((ch) => FONT[ch].forEach((r, k) => (rows[k] += r + " ")));
  const w = rows[0].length;
  let rects = "";
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === "█") rects += `<rect x="${x}" y="${y}" width="0.86" height="0.86" rx="0.12"/>`;
    }),
  );
  return `<svg viewBox="0 0 ${w} 5" role="img" aria-label="CLB TIN HOC">
    <defs><linearGradient id="asciiGrad" x1="0" x2="1">
      <stop offset="0" stop-color="#4cb8f5"/><stop offset=".55" stop-color="#8fd3ff"/><stop offset="1" stop-color="#fec503"/>
    </linearGradient></defs>
    <g fill="url(#asciiGrad)">${rects}</g></svg>`;
}

/* =========================================================
   2. BẤM RUN → BIÊN DỊCH TỪNG BƯỚC
   ========================================================= */
const BUILD = {
  py: {
    cmd: "python3 welcome.py",
    steps: ["Kiểm tra cú pháp welcome.py", "Nạp hàm join_club()"],
    out: (n) => `Xin chào ${n} đến với CLB Tin Học!`,
  },
  cpp: {
    cmd: "g++ main.cpp -o main && ./main",
    steps: ["Compiling main.cpp", "Linking iostream", "Building ./main"],
    out: (n) => `Welcome ${n} to IT Club NTU!`,
  },
  js: {
    cmd: "node app.js",
    steps: ["Resolving modules", "Executing welcome()"],
    out: (n) => `🚀 Sẵn sàng bùng nổ cùng ${n} tại CLB Tin Học!`,
  },
};

const TIPS = [
  "💡 Mẹo: Tham gia sinh hoạt CLB hàng tuần để tích lũy kinh nghiệm thực chiến!",
  "🔥 Sự kiện sắp tới: Workshop Làm quen với Git & GitHub cho người mới.",
  "💻 CLB luôn mở cửa hỗ trợ giải đáp bài tập Lập trình căn bản & Cấu trúc dữ liệu.",
];

async function runCode() {
  if (isRunning) return;
  finishTyping();
  isRunning = true;

  const runBtn = $(".run-btn");
  const timeEl = document.getElementById("exec-time");
  runBtn.disabled = true;
  timeEl.textContent = "Running...";

  const job = BUILD[currentLang];
  const name = escapeHtml(getStudentName());
  const t0 = performance.now();

  clearTerminal();
  tprint(`<span class="term-prompt">clb@ntu:~$</span> ${job.cmd}`, "t-white");
  await sleep(250);

  for (const step of job.steps) {
    const line = tprint(`&gt; ${step}<span class="dots"></span>`, "t-muted");
    const dots = line.querySelector(".dots");
    for (let k = 0; k < 3; k++) {
      await sleep(120);
      dots.textContent += ".";
    }
    line.insertAdjacentHTML("beforeend", ` <span class="t-ok">✔</span>`);
    await sleep(120);
  }

  await sleep(200);
  tprint(asciiArt("CLB TIN HOC"), "t-ascii");
  await sleep(250);
  tprint(`&gt; ${job.out(`<span class="t-warn">${name}</span>`)} 🎉`, "t-white fw-bold");
  await sleep(150);
  tprint(TIPS[Math.floor(Math.random() * TIPS.length)], "t-info small-line");
  tprint(`Process exited with code <span class="t-ok">0</span> · gõ <span class="t-warn">help</span> để xem thêm lệnh`, "t-muted small-line");

  timeEl.textContent = `Done in ${((performance.now() - t0) / 1000).toFixed(2)}s`;
  runBtn.disabled = false;
  isRunning = false;
}

/* =========================================================
   3. TERMINAL GÕ LỆNH
   ========================================================= */
const COMMANDS = {
  help: {
    desc: "Danh sách lệnh",
    run() {
      tprint("Các lệnh có thể dùng:", "t-white");
      Object.entries(COMMANDS)
        .filter(([, c]) => !c.hidden)
        .forEach(([k, c]) => tprint(`  <span class="t-warn">${k.padEnd(10, " ")}</span> ${c.desc}`, "t-pre"));
      tprint("Mẹo: phím Tab tự hoàn thành lệnh, ↑ ↓ để xem lại lệnh cũ.", "t-muted small-line");
    },
  },
  about: {
    desc: "Giới thiệu CLB",
    run() {
      tprint("CLB Tin Học — Khoa Công nghệ thông tin, Đại học Nha Trang", "t-white fw-bold");
      tprint("Câu lạc bộ học thuật hỗ trợ học tập, chia sẻ kiến thức và giúp sinh viên mới làm quen với chuyên ngành.");
      tprint("Slogan: &lt; Sẻ chia kiến thức — Kết nối đam mê /&gt;", "t-info");
    },
  },
  schedule: {
    desc: "Lịch các lớp học",
    run() {
      tprint("📅 Lịch sinh hoạt (18:30 – 20:30, Phòng Lab CNTT):", "t-white");
      tprint("  • Cơ Sở Lập Trình    — 1 buổi/tuần · tư duy logic, C/C++ cơ bản", "t-pre");
      tprint("  • Kỹ Thuật Lập Trình — 1 buổi/tuần · đệ quy, quay lui, QHĐ...", "t-pre");
    },
  },
  members: {
    desc: "Ban chủ nhiệm",
    run() {
      tprint("👥 Ban chủ nhiệm:", "t-white");
      tprint("  Chủ nhiệm      : Nguyễn Hạnh Quyên", "t-pre");
      tprint("  Phó chủ nhiệm  : Phạm Minh Quang", "t-pre");
      tprint("  Ban chuyên môn : Kỹ thuật • Truyền thông", "t-pre");
    },
  },
  activities: {
    desc: "Các hoạt động",
    run() {
      tprint("🚀 Hoạt động của CLB:", "t-white");
      ["Lớp Học Lập Trình (Cơ sở + Kỹ thuật)", "Thi IoT", "Thi Lập Trình", "Seminar & Workshop"].forEach((a, k) =>
        tprint(`  0${k + 1}. ${a}`, "t-pre"),
      );
      tprint('Gõ <span class="t-warn">goto activities</span> để xem chi tiết.', "t-muted small-line");
    },
  },
  contact: {
    desc: "Thông tin liên hệ",
    run() {
      const fb = document.querySelector('a[aria-label="Facebook"]');
      tprint("📬 Liên hệ:", "t-white");
      tprint('  Email    : <a href="mailto:clbtinhoc.kcntt@ntu.edu.vn">clbtinhoc.kcntt@ntu.edu.vn</a>', "t-pre");
      if (fb && fb.getAttribute("href") !== "#")
        tprint(`  Facebook : <a href="${fb.href}" target="_blank" rel="noopener">mở trang Facebook ↗</a>`, "t-pre");
    },
  },
  join: {
    desc: "Đăng ký tham gia CLB",
    run() {
      tprint("Đang mở form tham gia... 🎯", "t-ok");
      setTimeout(() => document.getElementById("contact").scrollIntoView({ behavior: "smooth" }), 400);
    },
  },
  goto: {
    desc: "Đi tới phần: home, member, video, activities, contact",
    run(args) {
      const id = args[0];
      const el = id && document.getElementById(id);
      if (!el) return tprint("Dùng: goto home | member | video | activities | contact", "t-err");
      tprint(`→ Đang chuyển tới #${id}...`, "t-ok");
      setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 300);
    },
  },
  run: { desc: "Chạy chương trình trong khung code", run: () => runCode() },
  whoami: {
    desc: "Bạn là ai?",
    run() {
      tprint(`${escapeHtml(getStudentName())} — tương lai là thành viên CLB Tin Học 😉`, "t-warn");
    },
  },
  date: { desc: "Ngày giờ hiện tại", run: () => tprint(new Date().toLocaleString("vi-VN")) },
  ls: {
    desc: "Liệt kê file",
    run: () => tprint('welcome.py  main.cpp  app.js  <span class="t-info">README.md</span>', "t-pre"),
  },
  cat: {
    hidden: true,
    run(args) {
      if ((args[0] || "").toLowerCase() === "readme.md") return COMMANDS.about.run();
      if (["welcome.py", "main.cpp", "app.js"].includes(args[0]))
        return tprint("Mở tab tương ứng phía trên để xem code nhé 👆", "t-muted");
      tprint(`cat: ${escapeHtml(args[0] || "")}: Không tìm thấy file`, "t-err");
    },
  },
  echo: { hidden: true, run: (args) => tprint(escapeHtml(args.join(" "))) },
  history: {
    hidden: true,
    run: () => cmdHistory.forEach((c, k) => tprint(`  ${String(k + 1).padStart(3, " ")}  ${escapeHtml(c)}`, "t-pre")),
  },
  sudo: {
    hidden: true,
    run(args) {
      if (args[0] === "join") {
        tprint("[sudo] password for you: ********", "t-muted");
        tprint("✔ Permission granted. Chào mừng thành viên mới của CLB Tin Học! 😎", "t-ok fw-bold");
      } else {
        tprint("Bạn không có trong file sudoers. Sự việc này sẽ được báo cáo cho Ban chủ nhiệm 👀", "t-err");
      }
    },
  },
  exit: { hidden: true, run: () => tprint("Không thoát được đâu, ở lại học code với CLB nhé 😄", "t-warn") },
  clear: { desc: "Xóa màn hình", run: clearTerminal },
};

const cmdHistory = [];
let historyIdx = 0;

function execCommand(raw) {
  const input = raw.trim();
  tprint(`<span class="term-prompt">clb@ntu:~$</span> ${escapeHtml(input)}`, "t-white");
  if (!input) return;
  cmdHistory.push(input);
  historyIdx = cmdHistory.length;

  const [name, ...args] = input.split(/\s+/);
  const cmd = COMMANDS[name.toLowerCase()];
  if (cmd) cmd.run(args);
  else tprint(`command not found: ${escapeHtml(name)} · gõ <span class="t-warn">help</span> để xem danh sách lệnh`, "t-err");
}

function initTerminal() {
  const input = document.getElementById("term-input");
  const terminal = document.getElementById("terminal");
  if (!input) return;

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      finishTyping();
      execCommand(input.value);
      input.value = "";
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (historyIdx > 0) input.value = cmdHistory[--historyIdx];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      historyIdx = Math.min(historyIdx + 1, cmdHistory.length);
      input.value = cmdHistory[historyIdx] || "";
    } else if (e.key === "Tab") {
      // tự hoàn thành tên lệnh
      const v = input.value.trim().toLowerCase();
      if (!v || v.includes(" ")) return;
      e.preventDefault();
      const match = Object.keys(COMMANDS).filter((k) => !COMMANDS[k].hidden && k.startsWith(v));
      if (match.length === 1) input.value = match[0] + " ";
      else if (match.length > 1) tprint(match.join("   "), "t-muted");
    }
  });

  // bấm vào vùng terminal (trừ link / chọn chữ) thì focus ô nhập
  terminal.addEventListener("click", (e) => {
    if (e.target.closest("a") || window.getSelection().toString()) return;
    input.focus({ preventScroll: true });
  });
}

/* ---------- Khởi động ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initTerminal();
  startTyping();
  // người xem sửa tên trong lúc đang gõ → hiện hết code luôn
  document.querySelectorAll(".student-input").forEach((el) => el.addEventListener("focus", finishTyping));
});
