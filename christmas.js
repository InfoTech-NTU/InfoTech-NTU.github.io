/* Hiệu ứng Giáng sinh: dây đèn + tuyết rơi. Xem christmas.css để biết cách gỡ. */
(() => {
  const lights = document.createElement("div");
  lights.className = "xmas-lights";
  lights.setAttribute("aria-hidden", "true");
  document.querySelector(".site-header").append(lights);

  // Người dùng bật "giảm chuyển động" thì không rơi tuyết
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "snow-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  let w, h, flakes = [];

  const newFlake = () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1.2 + Math.random() * 2.6,
    speed: 25 + Math.random() * 45, // px/giây
    phase: Math.random() * Math.PI * 2,
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Số bông tuyết theo bề rộng: điện thoại ~30, máy tính tối đa 110
    const count = Math.min(110, Math.max(30, Math.round(w / 14)));
    flakes = flakes.slice(0, count);
    while (flakes.length < count) flakes.push(newFlake());
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.strokeStyle = "rgba(90, 150, 210, 0.45)"; // viền xanh nhạt để thấy được trên nền trắng
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.phase += dt;
      f.x += Math.sin(f.phase) * 14 * dt;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);
})();
