// Adapted from the user's 山河有味 TechText component; see TECH-TEXT-LICENSE.txt.
(function(){const root=document.querySelector('.hero-tech-text');if(!root||!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const canvas=root.querySelector('canvas'),ctx=canvas&&canvas.getContext('2d');if(!ctx)return;const text='解码传播\n推演选择';
let glyphs = [],
      width = 0,
      height = 0,
      size = 60,
      lineHeight = 76;
    let font = "",
      color = "",
      dpr = 1,
      raf = 0,
      last = 0,
      clock = 0;
    let alive = true,
      visible = true,
      focused = document.hasFocus(),
      dragging = -1,
      pointerId = null;
    let frameAlpha = 0,
      frameX = 0,
      frameY = 0,
      frameWidth = 0;
    const pointer = { x: 0, y: 0, inside: false },
      grab = { x: 0, y: 0 };
    const approach = (a, b, dt, tau) =>
      a + (b - a) * (1 - Math.exp(-dt / tau));
    const wake = () => {
      if (!alive || !visible || document.hidden || !focused || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(draw);
    };
    const measure = () => {
      const style = getComputedStyle(root);
      size = parseFloat(style.fontSize);
      lineHeight = parseFloat(style.lineHeight) || size * 1.28;
      font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      color = style.color;
      width = root.clientWidth;
      height = root.clientHeight;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.font = font;
      glyphs = [];
      text.split("\n").forEach((line, row) => {
        const metrics = ctx.measureText(line);
        const baseline =
          row * lineHeight +
          (lineHeight -
            metrics.actualBoundingBoxAscent -
            metrics.actualBoundingBoxDescent) /
            2 +
          metrics.actualBoundingBoxAscent;
        let x = 0;
        for (const char of Array.from(line)) {
          const w = ctx.measureText(char).width;
          glyphs.push({
            char,
            x,
            y: baseline,
            width: w,
            dx: 0,
            dy: 0,
            vx: 0,
            vy: 0,
            outline: 0,
          });
          const spacing = parseFloat(style.letterSpacing);
          x += w + (Number.isFinite(spacing) ? spacing : 0);
        }
      });
      delete root.dataset.ready;
      wake();
    };
    const hit = (x, y) =>
      glyphs.findIndex(
        (g) =>
          x >= g.x + g.dx - 5 &&
          x <= g.x + g.dx + g.width + 5 &&
          y >= g.y + g.dy - size - 5 &&
          y <= g.y + g.dy + 9,
      );
    function draw(now) {
      raf = 0;
      if (!alive || !visible || document.hidden || !focused) return;
      const dt = Math.min((now - last) / 1000, 0.035);
      last = now;
      clock += dt;
      const index =
        dragging >= 0
          ? dragging
          : pointer.inside
            ? hit(pointer.x, pointer.y)
            : Math.floor(clock * 0.65) % glyphs.length;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.font = font;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.45;
      glyphs.forEach((g, i) => {
        if (i === dragging) {
          g.dx = approach(g.dx, pointer.x - grab.x, dt, 0.03);
          g.dy = approach(g.dy, pointer.y - grab.y, dt, 0.03);
        } else {
          g.vx += (-320 * g.dx - 22 * g.vx) * dt;
          g.vy += (-320 * g.dy - 22 * g.vy) * dt;
          g.dx += g.vx * dt;
          g.dy += g.vy * dt;
          if (
            Math.abs(g.dx) + Math.abs(g.dy) + Math.abs(g.vx) + Math.abs(g.vy) <
            0.05
          )
            g.dx = g.dy = g.vx = g.vy = 0;
        }
        g.outline = approach(
          g.outline,
          i === index && dragging !== i ? 1 : 0,
          dt,
          0.12,
        );
        ctx.globalAlpha = 1 - g.outline;
        ctx.fillText(g.char, g.x + g.dx, g.y + g.dy);
        ctx.globalAlpha = g.outline;
        ctx.setLineDash([4, 2]);
        ctx.strokeText(g.char, g.x + g.dx, g.y + g.dy);
        ctx.setLineDash([]);
      });
      const g = glyphs[index];
      frameAlpha = approach(frameAlpha, g ? 1 : 0, dt, 0.1);
      if (g) {
        frameX = approach(frameX, g.x + g.dx, dt, 0.08);
        frameY = approach(frameY, g.y + g.dy - size, dt, 0.08);
        frameWidth = approach(frameWidth, g.width, dt, 0.08);
        ctx.globalAlpha = 0.45 * frameAlpha;
        ctx.strokeRect(frameX + 0.5, frameY + 0.5, frameWidth, size + 5);
        ctx.globalAlpha = 0.9 * frameAlpha;
        for (const [x, y] of [
          [frameX, frameY],
          [frameX + frameWidth, frameY],
          [frameX, frameY + size + 5],
          [frameX + frameWidth, frameY + size + 5],
        ])
          ctx.fillRect(x - 2, y - 2, 4, 4);
        for (let i = 0; i < 15; i++) {
          const seed = Math.floor(clock * 2) + i * 17;
          const jitter = Math.sin(seed * 127.1) * 43758.5453;
          const t = jitter - Math.floor(jitter);
          ctx.globalAlpha = (0.2 + t * 0.4) * frameAlpha;
          const x = frameX + t * frameWidth,
            y = frameY + (i % 2 ? size + 10 : -5 - t * 10);
          ctx.fillRect(x, y, 2 + t * 2, 2 + t * 2);
        }
        ctx.font = "10px ui-monospace, monospace";
        ctx.globalAlpha = 0.65 * frameAlpha;
        ctx.fillText(
          `${g.char} ${Math.round(g.width)} × ${Math.round(size)}`,
          frameX,
          Math.max(10, frameY - 6),
        );
      }
      ctx.globalAlpha = 1;
      root.dataset.ready = "true";
      root.style.cursor =
        dragging >= 0 ? "grabbing" : pointer.inside && index >= 0 ? "grab" : "";
      raf = requestAnimationFrame(draw);
    }
    const locate = (e) => {
      const r = root.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const move = (e) => {
      locate(e);
      pointer.inside = true;
      wake();
    };
    const leave = () => {
      if (dragging < 0) pointer.inside = false;
    };
    const down = (e) => {
      if (e.button !== 0) return;
      locate(e);
      const index = hit(pointer.x, pointer.y);
      if (index < 0) return;
      dragging = index;
      pointerId = e.pointerId;
      grab.x = pointer.x - glyphs[index].dx;
      grab.y = pointer.y - glyphs[index].dy;
      root.setPointerCapture(e.pointerId);
      wake();
    };
    const release = () => {
      if (pointerId !== null && root.hasPointerCapture(pointerId))
        root.releasePointerCapture(pointerId);
      pointerId = null;
      dragging = -1;
      pointer.inside = false;
      wake();
    };
    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        release();
      } else wake();
    };
    const blur = () => {
      focused = false;
      cancelAnimationFrame(raf);
      raf = 0;
      release();
    };
    const focus = () => {
      focused = true;
      wake();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(root);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointerup", release);
    root.addEventListener("pointercancel", release);
    root.addEventListener("lostpointercapture", release);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", visibility);
    document.fonts.ready.then(() => {
      if (alive) measure();
    });
    measure();

})();
