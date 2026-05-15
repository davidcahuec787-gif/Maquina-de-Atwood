/* ═══════════════════════════════════════════════
   Máquina de Atwood — Lógica principal
   Variables: M, m, g, a, T
   Ecuaciones base:
     a = (M - m) · g / (M + m)
     T = 2·M·m·g / (M + m)
   ═══════════════════════════════════════════════ */

/* ─── Helpers ─────────────────────────────────── */

const getVal = (inputId, unitId) => {
    const raw = parseFloat(document.getElementById(inputId).value);
    const unit = unitId ? parseFloat(document.getElementById(unitId).value) : 1;
    if (isNaN(raw) || document.getElementById(inputId).value.trim() === "") return NaN;
    return raw * unit;
};

const isKnown = v => !isNaN(v) && isFinite(v);

/* ─── Motor de resolución ─────────────────────── */

/*
  Recibe un objeto con las variables conocidas { M, m, g, a, T }
  Cada valor es un número o NaN si no se conoce.
  Devuelve un objeto con TODOS los valores resueltos que sea posible,
  más un array "pasos" con las fórmulas usadas.
  Si no se puede resolver nada nuevo, devuelve null.
*/
function resolver({ M, m, g, a, T }) {

    const resultados = {};
    const pasos = [];
    let cambio = true;

    // Copia mutable del estado
    let sM = M, sm = m, sg = g, sa = a, sT = T;

    // Itera hasta que no haya nuevos valores que derivar
    while (cambio) {
        cambio = false;

        // ── a = (M - m)·g / (M + m) ──────────────────
        if (!isKnown(sa) && isKnown(sM) && isKnown(sm) && isKnown(sg)) {
            const denom = sM + sm;
            if (denom === 0) return { error: "M + m no puede ser cero." };
            sa = (sM - sm) * sg / denom;
            resultados.a = sa;
            pasos.push({ var: "a", formula: "a = (M − m)·g / (M + m)", valor: sa, unidad: "m/s²" });
            cambio = true;
        }

        // ── T = 2·M·m·g / (M + m) ────────────────────
        if (!isKnown(sT) && isKnown(sM) && isKnown(sm) && isKnown(sg)) {
            const denom = sM + sm;
            if (denom === 0) return { error: "M + m no puede ser cero." };
            sT = (2 * sM * sm * sg) / denom;
            resultados.T = sT;
            pasos.push({ var: "T", formula: "T = 2·M·m·g / (M + m)", valor: sT, unidad: "N" });
            cambio = true;
        }

        // ── M = m·(g + a) / (g − a) ──────────────────
        if (!isKnown(sM) && isKnown(sm) && isKnown(sg) && isKnown(sa)) {
            const denom = sg - sa;
            if (denom === 0) return { error: "g − a = 0: sistema imposible (a no puede igualar g)." };
            sM = sm * (sg + sa) / denom;
            if (sM <= 0) return { error: "M resultante ≤ 0: datos inconsistentes." };
            resultados.M = sM;
            pasos.push({ var: "M", formula: "M = m·(g + a) / (g − a)", valor: sM, unidad: "kg" });
            cambio = true;
        }

        // ── m = M·(g − a) / (g + a) ──────────────────
        if (!isKnown(sm) && isKnown(sM) && isKnown(sg) && isKnown(sa)) {
            const denom = sg + sa;
            if (denom === 0) return { error: "g + a = 0: sistema imposible." };
            sm = sM * (sg - sa) / denom;
            if (sm <= 0) return { error: "m resultante ≤ 0: datos inconsistentes." };
            resultados.m = sm;
            pasos.push({ var: "m", formula: "m = M·(g − a) / (g + a)", valor: sm, unidad: "kg" });
            cambio = true;
        }

        // ── g = a·(M + m) / (M − m) ──────────────────
        if (!isKnown(sg) && isKnown(sM) && isKnown(sm) && isKnown(sa)) {
            const denom = sM - sm;
            if (denom === 0) return { error: "M − m = 0: masas iguales, aceleración cero (no puede despejarse g)." };
            sg = sa * (sM + sm) / denom;
            if (sg <= 0) return { error: "g resultante ≤ 0: datos inconsistentes." };
            resultados.g = sg;
            pasos.push({ var: "g", formula: "g = a·(M + m) / (M − m)", valor: sg, unidad: "m/s²" });
            cambio = true;
        }

        // ── M desde T: M = T·(M+m) / (2·m·g)  → se despeja iterando con T y m ──
        // Forma cerrada: M = T·m / (2·m·g − T)
        if (!isKnown(sM) && isKnown(sT) && isKnown(sm) && isKnown(sg)) {
            const denom = 2 * sm * sg - sT;
            if (denom === 0) return { error: "2·m·g − T = 0: datos inconsistentes." };
            sM = (sT * sm) / denom;
            if (sM <= 0) return { error: "M resultante ≤ 0: datos inconsistentes." };
            resultados.M = sM;
            pasos.push({ var: "M", formula: "M = T·m / (2·m·g − T)", valor: sM, unidad: "kg" });
            cambio = true;
        }

        // ── m desde T: m = T·M / (2·M·g − T) ────────
        if (!isKnown(sm) && isKnown(sT) && isKnown(sM) && isKnown(sg)) {
            const denom = 2 * sM * sg - sT;
            if (denom === 0) return { error: "2·M·g − T = 0: datos inconsistentes." };
            sm = (sT * sM) / denom;
            if (sm <= 0) return { error: "m resultante ≤ 0: datos inconsistentes." };
            resultados.m = sm;
            pasos.push({ var: "m", formula: "m = T·M / (2·M·g − T)", valor: sm, unidad: "kg" });
            cambio = true;
        }

        // ── g desde T: g = T·(M + m) / (2·M·m) ──────
        if (!isKnown(sg) && isKnown(sT) && isKnown(sM) && isKnown(sm)) {
            const denom = 2 * sM * sm;
            if (denom === 0) return { error: "2·M·m = 0: alguna masa es cero." };
            sg = sT * (sM + sm) / denom;
            if (sg <= 0) return { error: "g resultante ≤ 0: datos inconsistentes." };
            resultados.g = sg;
            pasos.push({ var: "g", formula: "g = T·(M + m) / (2·M·m)", valor: sg, unidad: "m/s²" });
            cambio = true;
        }
    }

    if (Object.keys(resultados).length === 0) return null;
    return { resultados, pasos, estado: { M: sM, m: sm, g: sg, a: sa, T: sT } };
}

/* ─── Función principal llamada desde el HTML ─── */

function calcular() {
    const M = getVal("inputM", "unitM");
    const m = getVal("inputm", "unitm");
    const g = getVal("inputG", null);
    const a = getVal("inputA", null);
    const T = getVal("inputT", null);

    const conocidos = [M, m, g, a, T].filter(v => isKnown(v)).length;

    if (conocidos < 2) {
        mostrarError("Ingresa al menos 2 valores para resolver el sistema.");
        return;
    }

    const resultado = resolver({ M, m, g, a, T });

    if (!resultado) {
        mostrarError("No hay suficientes datos para resolver ninguna variable.");
        return;
    }

    if (resultado.error) {
        mostrarError(resultado.error);
        return;
    }

    mostrarResultados(resultado);
}

/* ─── Mostrar resultados ──────────────────────── */

function mostrarResultados({ pasos, estado }) {
    const contenedor = document.getElementById("resultContainer");
    const wrapper = document.getElementById("resultWrapper");

    contenedor.innerHTML = "";

    pasos.forEach((paso, i) => {
        const card = document.createElement("div");
        card.className = "result-card";
        card.style.animationDelay = `${i * 0.08}s`;
        card.innerHTML = `
            <div class="result-var">${paso.var}</div>
            <div class="result-value">${paso.valor.toFixed(4)} <span class="result-unit">${paso.unidad}</span></div>
            <div class="result-formula">${paso.formula}</div>
        `;
        contenedor.appendChild(card);
    });

    wrapper.classList.remove("hidden");
    wrapper.classList.add("visible");

    spawnParticles();

    // Notificar a animation.js si está cargado
    if (typeof window.triggerAnimation === "function") {
        window.triggerAnimation(estado);
    }
}

function mostrarError(msg) {
    const contenedor = document.getElementById("resultContainer");
    const wrapper = document.getElementById("resultWrapper");

    contenedor.innerHTML = `<div class="result-error">⚠ ${msg}</div>`;
    wrapper.classList.remove("hidden");
    wrapper.classList.add("visible");
}

/* ─── Limpiar ─────────────────────────────────── */

function limpiar() {
    ["inputM", "inputm", "inputG", "inputA", "inputT"].forEach(id => {
        document.getElementById(id).value = "";
    });

    // Restaurar g al valor por defecto
    document.getElementById("inputG").value = "9.8";

    const wrapper = document.getElementById("resultWrapper");
    wrapper.classList.remove("visible");
    wrapper.classList.add("hidden");

    if (typeof window.resetAnimation === "function") {
        window.resetAnimation();
    }
}

/* ─── Sistema de partículas (decorativo) ──────── */

const canvas = document.getElementById("particleCanvas");
const ctx = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function spawnParticles() {
    const btn = document.getElementById("btnCalcular");
    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 4;
        particles.push({
            x: cx, y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            size: 2 + Math.random() * 3,
            color: Math.random() > 0.5 ? "#4af0b0" : "#5b8fff"
        });
    }
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => p.alpha > 0.02);

    for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.07;
        p.alpha *= 0.92;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(animateParticles);
}

animateParticles();