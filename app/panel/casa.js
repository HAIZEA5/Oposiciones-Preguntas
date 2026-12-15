/* Panel de Haizea · pestaña «Comprar casa».
   Lee la hoja «CUENTA VIVIENDA Y CASA» (solo lectura) y enseña de un vistazo
   qué casa puedes comprar en cada caso y qué casas de las que miras entran. */
(function () {
  "use strict";
  const HOJA = "1N1fLN6a_X3vex_ehtuAW_M6FTO7adMRebSepIPkeKgg";
  const URL_HOJA = "https:" + "/" + "/docs.google.com/spreadsheets/d/" + HOJA + "/edit";
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => { const t = String(v == null ? "" : v).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."); const n = parseFloat(t); return isNaN(n) ? 0 : n; };
  const eur = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " €";
  const si = v => String(v || "").trim().startsWith("✔");

  /* ---------- Pestaña y sección ---------- */
  function montar() {
    const nav = $(".tabs");
    if (!nav || $('[data-go="compra"]')) return;
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.dataset.go = "compra"; b.setAttribute("aria-selected", "false");
    b.textContent = "Comprar casa";
    const din = nav.querySelector('[data-go="dinero"]');
    nav.insertBefore(b, din ? din.nextSibling : null);
    const s = document.createElement("section");
    s.dataset.tab = "compra"; s.hidden = true; s.setAttribute("aria-labelledby", "h-compra");
    s.style.cssText = "display:grid;gap:14px";
    s.innerHTML = `<div class="tasks-head"><h2 id="h-compra">Comprar casa</h2><a class="mini" href="${URL_HOJA}" target="_blank" rel="noopener">Abrir la hoja ↗</a></div><div id="cc" class="cc"><div class="empty">Leyendo tu hoja de la cuenta vivienda…</div></div>`;
    const ref = $('section[data-tab="dinero"]');
    (ref && ref.parentNode ? ref.parentNode : document.body).insertBefore(s, ref ? ref.nextSibling : null);
    const css = document.createElement("style");
    css.textContent = `
.cc{display:grid;gap:14px}
.cc .card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;display:grid;gap:8px;align-content:start}
.cc h3{font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-family:var(--f-body);font-weight:600;margin:0}
.cc .ctv{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:baseline}
.cc .ctv b{font-family:var(--f-display);font-size:1.3rem;color:var(--pine);font-variant-numeric:tabular-nums}
.cc .ctv span{color:var(--muted);font-size:.85rem}
.cc .accion{background:var(--warn-soft);color:var(--warn);border-radius:10px;padding:8px 12px;font-weight:600;font-size:.9rem}
.cc .casos{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.cc .caso{text-align:left;cursor:pointer;background:var(--surface);border:2px solid var(--line);border-radius:var(--r);padding:12px 14px;display:grid;gap:4px;color:var(--ink);font:inherit}
.cc .caso[aria-pressed="true"]{border-color:var(--pine);background:var(--pine-soft)}
.cc .caso .q{font-size:.85rem;color:var(--muted);font-weight:600}
.cc .caso .max{font-family:var(--f-display);font-weight:700;font-size:1.3rem;line-height:1.1;color:var(--pine);font-variant-numeric:tabular-nums}
.cc .caso .cuando{font-size:.8rem;color:var(--muted)}
.cc .caso .n{font-size:.85rem;font-weight:600}
.cc .caso.no .max{color:var(--late)}
.cc .casas{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.cc .casas li{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:3px}
.cc .casas .t{font-weight:600}
.cc .casas .d{font-size:.85rem;color:var(--muted);font-variant-numeric:tabular-nums}
.cc .casas .v{font-size:.82rem}
.cc .fav{color:var(--warn)}
.cc table{width:100%;border-collapse:collapse;font-size:.85rem;font-variant-numeric:tabular-nums}
.cc td,.cc th{padding:5px 6px;border-bottom:1px solid var(--line);text-align:left}
.cc td.r,.cc th.r{text-align:right}
.cc .aviso{font-size:.82rem;color:var(--warn)}`;
    document.head.appendChild(css);
    document.addEventListener("click", ev => {
      const c = ev.target.closest("[data-caso]");
      if (c) { elegido = c.dataset.caso; pintar(); const l = $("#cc-lista"); if (l) l.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      if (ev.target.closest("[data-cc-otra]")) cargar();
    });
  }

  /* ---------- Datos ---------- */
  let datos = null, error = "", elegido = "";
  async function leer(m, range) {
    const res = await m.callTool("Google Sheets", "get_values", { spreadsheetId: HOJA, range }, { cache: { staleTime: 600000, gcTime: 3600000 } });
    const p = res && res.payload;
    const o = typeof p === "string" ? JSON.parse(p) : p;
    return (o && Array.isArray(o.values)) ? o.values : [];
  }
  const fila = (rows, txt) => rows.find(r => r && String(r[0] || "").trim().toLowerCase().startsWith(txt.toLowerCase())) || [];

  async function cargar() {
    error = ""; datos = null; pintar();
    let m = null;
    try { m = window.claude && window.claude.use ? await window.claude.use("mcp") : null; } catch (e) { m = null; }
    if (!m) { error = "Sin conexión con tu hoja. Recarga la página."; pintar(); return; }
    try {
      const [ini, cas] = await Promise.all([leer(m, "INICIO!A1:F47"), leer(m, "'CASAS QUE MIRO'!A5:Z2000")]);
      const iOp = ini.findIndex(r => r && r[0] === "Oposición");
      const iFin = ini.findIndex(r => r && String(r[0] || "").startsWith("🏘"));
      const opos = [];
      for (let i = iOp + 1; i > 0 && i < (iFin > 0 ? iFin : ini.length); i++) {
        const r = ini[i]; if (!r || !r[0] || String(r[0]).startsWith("Hoy")) continue;
        opos.push({ n: r[0], g: r[1], sueldo: num(r[2]), hoy: num(r[3]), d2036: num(r[4]) });
      }
      const hoy = fila(ini, "Hoy (Global"), par = fila(ini, "Hoy + pareja (vuestros"), venta = fila(ini, "Hoy + pareja + venta");
      const mete = fila(ini, "👉 Mete antes"), plazo = fila(ini, "Tienes hasta");
      const casas = cas.filter(r => r && r[0] && num(r[3]) > 0).map(r => ({
        n: String(r[0]).replace(/^⭐\s*/, ""), fav: String(r[0]).startsWith("⭐") || r[21] === "Favorita",
        link: (String(r[2] || "").match(/https?:\S+/) || [""])[0], precio: num(r[3]), m2: r[4], hab: r[6], est: r[7],
        reforma: num(r[8]), total: num(r[10]), ahorro: num(r[13]),
        sola: si(r[14]), c2: si(r[15]), c1: si(r[16]), mejor: si(r[17]), min: r[18], ver: r[19], estado: r[21] || "", venta: si(r[22]), hoySola: si(r[23]), muni: r[24] || ""
      })).filter(c => !/retirad|descartad/i.test(c.estado));
      const rango = g => { const xs = opos.filter(o => o.g === g).map(o => o.d2036); return xs.length ? [Math.min(...xs), Math.max(...xs)] : null; };
      const mejor = opos.slice().sort((a, b) => b.d2036 - a.d2036)[0];
      const parMax = num(par[3]);
      datos = {
        desgrava: num(fila(ini, "Te desgravas")[1]),
        mete: num(mete[1]), plazo: plazo[1] || "", queda: plazo[2] || "",
        opos, casas,
        casos: [
          { id: "venta", q: "YA · con tu pareja y vendiendo su casa", max: num(venta[3]), cuando: "Compráis ahora: vuestros dos sueldos + lo que saca de su casa", ok: c => c.venta },
          { id: "pareja", q: "YA · con tu pareja, sin vender su casa", max: parMax, cuando: "Vuestros dos sueldos para la hipoteca; la entrada sale de tus ahorros", ok: c => c.total <= parMax, aprox: true },
          mejor ? { id: "mejor", q: "2036 · tú sola con la mejor plaza", max: mejor.d2036, cuando: mejor.n + " (" + mejor.g + ")", ok: c => c.mejor } : null,
          { id: "c1", q: "2036 · tú sola con una plaza C1", max: (rango("C1") || [0, 0])[0], hasta: (rango("C1") || [0, 0])[1], cuando: "Administrativa", ok: c => c.c1 },
          { id: "c2", q: "2036 · tú sola con una plaza C2", max: (rango("C2") || [0, 0])[0], hasta: (rango("C2") || [0, 0])[1], cuando: "Auxiliar", ok: c => c.c2 },
          { id: "sola", q: "2036 · tú sola con tu sueldo de hoy", max: num(hoy[4]), cuando: "Sin plaza y sin pareja (hoy: hasta " + eur(num(hoy[3])) + ")", ok: c => c.sola }
        ].filter(Boolean)
      };
      if (!datos.casos.some(c => c.id === elegido)) elegido = datos.casos[0].id;
    } catch (e) {
      error = "No he podido leer tu hoja «CUENTA VIVIENDA Y CASA». Si es la primera vez, ábrela una vez y vuelve.";
    }
    pintar();
  }

  /* ---------- Pintar ---------- */
  function pintar() {
    const el = $("#cc"); if (!el) return;
    if (error) { el.innerHTML = `<div class="empty">${esc(error)}<br><button type="button" class="mini" data-cc-otra>Volver a intentarlo</button></div>`; return; }
    if (!datos) { el.innerHTML = `<div class="empty">Leyendo tu hoja de la cuenta vivienda…</div>`; return; }
    const d = datos, caso = d.casos.find(c => c.id === elegido) || d.casos[0];
    const entran = d.casas.filter(caso.ok).sort((a, b) => (b.fav - a.fav) || (a.precio - b.precio));
    const fin = new Date().getMonth() === 11 || new Date().getMonth() === 10;
    el.innerHTML = `
      <div class="card"><h3>Cuenta vivienda</h3>
        <div class="ctv"><b>${eur(d.desgrava)}</b><span>te desgravas este año</span><span>Límite para comprar: <strong>${esc(d.plazo)}</strong> (${esc(d.queda)})</span></div>
        ${d.mete > 0 && fin ? `<div class="accion">👉 Mete ${eur(d.mete)} antes del 31/12 para desgravarte lo máximo (cada 100 € = 23 € menos de impuestos)</div>` : ""}
      </div>
      <div class="card"><h3>¿Qué casa me puedo comprar?</h3><p class="note">Toca un caso para ver qué casas de las que miras entran.</p>
        <div class="casos">${d.casos.map(c => {
          const n = d.casas.filter(c.ok).length;
          return `<button type="button" class="caso${n ? "" : " no"}" data-caso="${c.id}" aria-pressed="${c.id === caso.id}">
            <span class="q">${esc(c.q)}</span>
            <span class="max">${c.hasta && c.hasta !== c.max ? eur(c.max).replace(" €", "") + " – " + eur(c.hasta) : "hasta " + eur(c.max)}</span>
            <span class="cuando">${esc(c.cuando)}</span>
            <span class="n">${n ? "🏠 " + n + " casa" + (n === 1 ? "" : "s") + " de tu lista" : "Ninguna de tu lista"}</span></button>`;
        }).join("")}</div>
        <p class="aviso">El sueldo de tu pareja en AJUSTES es estimado hasta que pongas el real; los casos «con tu pareja» dependen de ese supuesto. Cada casa enseña siempre los tres escenarios: hoy sola, en 2036 y ya con tu pareja + venta.</p>
      </div>
      <div class="card" id="cc-lista" style="scroll-margin-top:60px"><h3>${esc(caso.q)} · ${entran.length} casa${entran.length === 1 ? "" : "s"}</h3>
        ${caso.aprox ? `<p class="note">Aproximado: entra si el total (compra + reforma + gastos) no pasa de ${eur(caso.max)}.</p>` : ""}
        ${entran.length ? `<ul class="casas">${entran.slice(0, 40).map(c => `<li>
            <span class="t">${c.fav ? '<span class="fav">★</span> ' : ""}${c.link ? `<a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.n)}</a>` : esc(c.n)}</span>
            <span class="d">${eur(c.precio)}${c.m2 ? " · " + esc(c.m2) + " m²" : ""}${c.hab ? " · " + esc(c.hab) + " hab." : ""}${c.min ? " · " + esc(c.min) + " min a Trápaga" : ""}${c.est ? " · " + esc(c.est) : ""}</span>
            <span class="d">Hoy, tú sola: ${c.hoySola ? "sí" : "no"} · En 2036: ${c.c2 ? "sí con plaza C2" : c.c1 ? "sí con plaza C1" : c.mejor ? "solo con la mejor plaza" : c.sola ? "sí con tu sueldo de hoy" : "no"} · Ya, con tu pareja y la venta de su casa: ${c.venta ? "sí" : "no"}</span>
            <span class="d">Necesitas ahorrado: <strong>${eur(c.ahorro)}</strong>${c.estado ? " · " + esc(c.estado) : ""}</span>
            ${c.ver ? `<details><summary class="v">Qué preguntar</summary><span class="v">${esc(c.ver)}</span></details>` : ""}
          </li>`).join("")}</ul>${entran.length > 40 ? `<p class="note">Y ${entran.length - 40} más en la hoja.</p>` : ""}` : `<p class="note">Con este caso no te entra ninguna de las casas que tienes apuntadas.</p>`}
      </div>
      <details class="card"><summary><h3 style="display:inline">Por oposición (tú sola, comprando en 2036)</h3></summary>
        <table><thead><tr><th>Plaza</th><th>Grupo</th><th class="r">Neto/mes</th><th class="r">Casa máx. 2036</th></tr></thead>
        <tbody>${d.opos.map(o => `<tr><td>${esc(o.n)}</td><td>${esc(o.g)}</td><td class="r">${eur(o.sueldo)}</td><td class="r">${eur(o.d2036)}</td></tr>`).join("")}</tbody></table>
      </details>`;
  }

  function arrancar() { montar(); cargar(); if (location.hash === "#compra" && window.irA) window.irA("compra", false); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar); else arrancar();
})();
