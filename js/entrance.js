/* ==========================================
   入场动画控制（entrance.js）
   - 清爽粒子：柔光小点缓慢上浮，随日夜模式变色
   - 页面加载完成后淡出并移除入场屏
   - 最少展示 1800ms，最多 4000ms 兜底
   - 播完写 sessionStorage，同一会话不再播放
   ========================================== */
(function () {
  var screen = document.getElementById('entrance-screen');
  if (!screen) return;

  var START = performance.now();
  var MIN_SHOW = 1800;  // 至少展示，粒子有时间铺开
  var MAX_SHOW = 4000;  // 兜底，防止 load 事件迟迟不来

  /* ---------------- 粒子系统 ---------------- */
  var canvas = document.getElementById('entrance-particles');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var particles = [];
  var rafId = null;
  var running = false;
  var PARTICLE_COUNT = 32;

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function resize() {
    if (!canvas) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }

  function makeParticle(anywhere) {
    var r = 1 + Math.random() * 2.2;          // 半径 1~3.2px
    return {
      x: Math.random() * canvas.width,
      y: anywhere ? Math.random() * canvas.height
                  : canvas.height + 10,
      r: r,
      vy: -(0.15 + Math.random() * 0.45),      // 缓慢上浮
      vx: (Math.random() - 0.5) * 0.2,         // 轻微水平漂移
      alpha: 0.15 + Math.random() * 0.35,      // 柔和不刺眼
      pulse: Math.random() * Math.PI * 2,      // 呼吸相位
      pulseSpeed: 0.008 + Math.random() * 0.015
    };
  }

  function tick() {
    if (!running) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var color = isDark() ? '184,188,194' : '73,80,87';

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += p.pulseSpeed;

      // 飘出顶部则回到底部重生；左右出界则回卷
      if (p.y < -10) { particles[i] = makeParticle(false); continue; }
      if (p.x < -10) p.x = canvas.width + 10;
      if (p.x > canvas.width + 10) p.x = -10;

      // 呼吸式透明度
      var a = p.alpha * (0.7 + 0.3 * Math.sin(p.pulse));

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + color + ',' + a.toFixed(3) + ')';
      ctx.fill();
    }
    rafId = requestAnimationFrame(tick);
  }

  function startParticles() {
    if (!ctx || !canvas) return;
    resize();
    window.addEventListener('resize', resize);
    for (var i = 0; i < PARTICLE_COUNT; i++) particles.push(makeParticle(true));
    running = true;
    rafId = requestAnimationFrame(tick);
  }

  function stopParticles() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  }

  /* ---------------- 淡出控制 ---------------- */
  function dismiss() {
    if (!screen.parentNode) return;
    screen.classList.add('entrance-done');
    try { sessionStorage.setItem('entrance-played', '1'); } catch (e) {}
    // 淡出过渡期间让粒子再漂一会儿，随后统一清理
    setTimeout(function () {
      stopParticles();
      if (screen.parentNode) screen.parentNode.removeChild(screen);
    }, 650);
  }

  function schedule() {
    var elapsed = performance.now() - START;
    setTimeout(dismiss, Math.max(0, MIN_SHOW - elapsed));
  }

  startParticles();

  if (document.readyState === 'complete') {
    schedule();
  } else {
    window.addEventListener('load', schedule, { once: true });
    setTimeout(dismiss, MAX_SHOW); // 兜底
  }
})();
