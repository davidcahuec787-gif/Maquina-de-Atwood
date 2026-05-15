/* ═══════════════════════════════════════════════
   Máquina de Atwood — Animación
   Dibuja: polea, cuerda, bloque M (azul), bloque m (rojo)
   Se activa con window.triggerAnimation({ M, m, g, a, T })
   Se resetea con window.resetAnimation()
   ═══════════════════════════════════════════════ */

const animCanvas = document.getElementById("animCanvas");
const actx       = animCanvas.getContext("2d");

/* ─── Colores ──────────────────────────────────── */
const C = {
  bg:       "#0d1018",
  border:   "#252a3a",
  rope:     "#8899bb",
  pulley:   "#2a3050",
  pulleyRim:"#4a5580",
  axle:     "#5b8fff",
  blockM:   "#3a6bff",  // azul — masa mayor
  blockm:   "#ff4466",  // rojo — masa menor
  blockBdr: "rgba(255,255,255,.12)",
  label:    "#e8eaf0",
  muted:    "#6b7290",
  accentG:  "#4af0b0",
  accentB:  "#5b8fff",
  arrow:    "#4af0b0",
};

/* ─── Estado de la animación ───────────────────── */
let animState = {
  running:   false,
  posM:      0,      // posición vertical del bloque M (px desde centro, + = abajo)
  posm:      0,      // posición vertical del bloque m (simétrico)
  vel:       0,      // velocidad actual (px/frame)
  baseAccel: 0,      // aceleración base (siempre positiva)
  maxDist:   0,      // límite antes de reiniciar
  raf:       null,
  pauseUntil:0,      // timestamp hasta el que no se mueve (pausa en extremo)
  labelA:    "",     // texto "a = X m/s²"
  labelT:    "",     // texto "T = X N"
  dirDown:   true,   // true = M baja, m sube — fijo para todo el ciclo
};

/* ─── Resize ───────────────────────────────────── */
function resizeAnim() {
  const dpr = window.devicePixelRatio || 1;
  const rect = animCanvas.getBoundingClientRect();
  animCanvas.width  = rect.width  * dpr;
  animCanvas.height = rect.height * dpr;
  actx.scale(dpr, dpr);
  if (!animState.running) drawIdle();
}

window.addEventListener("resize", resizeAnim);

/* ─── Utilidades de dibujo ─────────────────────── */
function W() { return animCanvas.getBoundingClientRect().width;  }
function H() { return animCanvas.getBoundingClientRect().height; }

function drawRoundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill)   { ctx.fillStyle = fill;   ctx.fill();   }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

function drawArrow(ctx, x, y, length, direction, color, label) {
  // direction: 1 = abajo, -1 = arriba
  const headSize = 7;
  ctx.strokeStyle = color;
  ctx.fillStyle   = color;
  ctx.lineWidth   = 2;

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + length * direction);
  ctx.stroke();

  // Punta
  ctx.beginPath();
  ctx.moveTo(x, y + length * direction);
  ctx.lineTo(x - headSize / 2, y + (length - headSize) * direction);
  ctx.lineTo(x + headSize / 2, y + (length - headSize) * direction);
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.fillStyle   = color;
    ctx.font        = "bold 10px 'Space Mono', monospace";
    ctx.textAlign   = "center";
    ctx.fillText(label, x, y + (length + 14) * direction);
  }
}

/* ─── Dibujo principal ─────────────────────────── */
function draw(offsetM, offsetm) {
  const w = W(), h = H();
  actx.clearRect(0, 0, w, h);

  // Fondo
  actx.fillStyle = C.bg;
  actx.fillRect(0, 0, w, h);

  const cx     = w / 2;         // centro horizontal
  const pulleyR = 28;           // radio polea
  const pulleyY = 32;           // centro Y de la polea
  const ropeX_L = cx - pulleyR * 0.55;  // cuerda lado izquierdo (M)
  const ropeX_R = cx + pulleyR * 0.55;  // cuerda lado derecho  (m)

  const blockW = 44, blockH = 36;
  const ropeTop = pulleyY + pulleyR;   // donde comienza la cuerda colgante

  // Longitud de cuerda visible (hasta el bloque)
  const baseRope = h * 0.28;
  const ropeLen_M = baseRope + offsetM;
  const ropeLen_m = baseRope + offsetm;

  const blockM_y = ropeTop + ropeLen_M;   // top del bloque M
  const blockm_y = ropeTop + ropeLen_m;   // top del bloque m

  /* ── Barra soporte (techo) ── */
  actx.fillStyle = C.border;
  actx.fillRect(cx - 4, 0, 8, pulleyY);

  /* ── Cuerda izquierda (M) ── */
  actx.strokeStyle = C.rope;
  actx.lineWidth   = 2;
  actx.beginPath();
  actx.moveTo(ropeX_L, ropeTop);
  actx.lineTo(ropeX_L, blockM_y);
  actx.stroke();

  /* ── Cuerda derecha (m) ── */
  actx.beginPath();
  actx.moveTo(ropeX_R, ropeTop);
  actx.lineTo(ropeX_R, blockm_y);
  actx.stroke();

  /* ── Polea ── */
  // Sombra
  actx.shadowColor = "rgba(91,143,255,.3)";
  actx.shadowBlur  = 12;
  actx.beginPath();
  actx.arc(cx, pulleyY, pulleyR, 0, Math.PI * 2);
  actx.fillStyle = C.pulley;
  actx.fill();
  actx.shadowBlur = 0;

  // Borde polea
  actx.beginPath();
  actx.arc(cx, pulleyY, pulleyR, 0, Math.PI * 2);
  actx.strokeStyle = C.pulleyRim;
  actx.lineWidth   = 2.5;
  actx.stroke();

  // Eje central
  actx.beginPath();
  actx.arc(cx, pulleyY, 6, 0, Math.PI * 2);
  actx.fillStyle = C.axle;
  actx.fill();

  // Detalle radio
  actx.strokeStyle = "rgba(91,143,255,.3)";
  actx.lineWidth   = 1;
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + (animState.posM * 0.04);
    actx.beginPath();
    actx.moveTo(cx + 7 * Math.cos(angle), pulleyY + 7 * Math.sin(angle));
    actx.lineTo(cx + (pulleyR - 4) * Math.cos(angle), pulleyY + (pulleyR - 4) * Math.sin(angle));
    actx.stroke();
  }

  /* ── Bloque M (azul, lado izquierdo) ── */
  const bMx = ropeX_L - blockW / 2;
  const bMy = blockM_y;

  actx.shadowColor = "rgba(58,107,255,.4)";
  actx.shadowBlur  = 10;
  drawRoundRect(actx, bMx, bMy, blockW, blockH, 5, C.blockM, C.blockBdr);
  actx.shadowBlur = 0;

  actx.fillStyle  = "rgba(255,255,255,.9)";
  actx.font       = "bold 13px 'Space Mono', monospace";
  actx.textAlign  = "center";
  actx.textBaseline = "middle";
  actx.fillText("M", ropeX_L, bMy + blockH / 2);

  /* ── Bloque m (rojo, lado derecho) ── */
  const bmx = ropeX_R - blockW / 2;
  const bmy = blockm_y;

  actx.shadowColor = "rgba(255,68,102,.4)";
  actx.shadowBlur  = 10;
  drawRoundRect(actx, bmx, bmy, blockW, blockH, 5, C.blockm, C.blockBdr);
  actx.shadowBlur = 0;

  actx.fillStyle  = "rgba(255,255,255,.9)";
  actx.font       = "bold 13px 'Space Mono', monospace";
  actx.textAlign  = "center";
  actx.textBaseline = "middle";
  actx.fillText("m", ropeX_R, bmy + blockH / 2);

  /* ── Flechas de peso (Mg, mg) ── */
  const arrowLen = 30;
  drawArrow(actx, ropeX_L, bMy + blockH, arrowLen, 1, "#aab4cc", "Mg");
  drawArrow(actx, ropeX_R, bmy + blockH, arrowLen, 1, "#aab4cc", "mg");

  /* ── Flechas de tensión (T) ── */
  drawArrow(actx, ropeX_L, bMy, 22, -1, C.accentB, "T");
  drawArrow(actx, ropeX_R, bmy, 22, -1, C.accentB, "T");

  /* ── Flecha de aceleración ── */
  if (animState.running) {
    const aDir_M = animState.dirDown ? 1 : -1;
    const aDir_m = animState.dirDown ? -1 : 1;
    drawArrow(actx, bMx - 14, bMy + blockH / 2, 28, aDir_M, C.arrow, "a");
    drawArrow(actx, bmx + blockW + 14, bmy + blockH / 2, 28, aDir_m, C.arrow, "a");
  }

  /* ── Labels resultado (a y T) ── */
  if (animState.labelA || animState.labelT) {
    actx.font      = "10px 'Space Mono', monospace";
    actx.textAlign = "center";
    actx.textBaseline = "alphabetic";

    if (animState.labelA) {
      actx.fillStyle = C.accentG;
      actx.fillText(animState.labelA, cx, h - 22);
    }
    if (animState.labelT) {
      actx.fillStyle = C.accentB;
      actx.fillText(animState.labelT, cx, h - 8);
    }
  }

  /* ── Estado en reposo ── */
  if (!animState.running && !animState.labelA) {
    actx.font      = "11px 'Space Mono', monospace";
    actx.fillStyle = C.muted;
    actx.textAlign = "center";
    actx.textBaseline = "middle";
    actx.fillText("Ingresa valores y presiona Resolver", cx, h - 16);
  }
}

/* ─── Estado en reposo ─────────────────────────── */
function drawIdle() {
  draw(0, 0);
}

/* ─── Loop de animación ────────────────────────── */
function animLoop(ts) {
  if (!animState.running) return;

  // Pausa en el extremo — esperar hasta pauseUntil
  if (ts < animState.pauseUntil) {
    draw(animState.posM, animState.posm);
    animState.raf = requestAnimationFrame(animLoop);
    return;
  }

  const sign = animState.dirDown ? 1 : -1;
  animState.vel  += animState.baseAccel;
  animState.posM += animState.vel * sign;
  animState.posm  = -animState.posM;   // siempre simétrico

  // Al llegar al límite: pausa 400ms y reinicia desde el centro
  if (Math.abs(animState.posM) >= animState.maxDist) {
    animState.posM     = 0;
    animState.posm     = 0;
    animState.vel      = 0;
    animState.pauseUntil = ts + 1200;
  }

  draw(animState.posM, animState.posm);
  animState.raf = requestAnimationFrame(animLoop);
}

/* ─── API pública ──────────────────────────────── */

window.triggerAnimation = function({ M, m, g, a, T, estado }) {

  // Detener loop anterior
  if (animState.raf) cancelAnimationFrame(animState.raf);

  // Obtener estado final si viene del resolver
  const st = estado || { M, m, g, a, T };

  // Dirección: M baja si M > m
  const massM = st.M || M;
  const massm = st.m || m;
  animState.dirDown = (!isNaN(massM) && !isNaN(massm)) ? (massM >= massm) : true;

  // Escalar aceleración a píxeles (visualmente razonable)
  const realA = isNaN(st.a) ? (a || 0) : st.a;
  const scaledAccel = Math.max(0.008, Math.min(Math.abs(realA) * 0.02, 0.12));

  animState.baseAccel = scaledAccel;
  animState.vel       = 0;
  animState.posM      = 0;
  animState.posm      = 0;
  animState.pauseUntil= 0;
  animState.maxDist   = H() * 0.22;
  animState.running = true;

  // Labels
  const aVal = isNaN(st.a) ? a : st.a;
  const tVal = isNaN(st.T) ? T : st.T;
  animState.labelA = (!isNaN(aVal) && isFinite(aVal)) ? `a = ${aVal.toFixed(3)} m/s²` : "";
  animState.labelT = (!isNaN(tVal) && isFinite(tVal)) ? `T = ${tVal.toFixed(3)} N`    : "";

  animState.raf = requestAnimationFrame(animLoop);
};

window.resetAnimation = function() {
  if (animState.raf) cancelAnimationFrame(animState.raf);
  animState.running    = false;
  animState.posM       = 0;
  animState.posm       = 0;
  animState.vel        = 0;
  animState.baseAccel  = 0;
  animState.pauseUntil = 0;
  animState.labelA     = "";
  animState.labelT     = "";
  drawIdle();
};

/* ─── Init ─────────────────────────────────────── */
resizeAnim();