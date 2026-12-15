/* Panel de Haizea · secciones Coche, Práctico, Casa y Canal, vacaciones (en Calendario),
   gastos del coche (en Dinero) y la tarjeta «Avisos» de Hoy.
   Va aparte del script principal: solo necesita el HTML del panel y window.claude.use("db"). */
(function () {
  "use strict";

  /* ---------- Utilidades ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const aFecha = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const HOY = iso(new Date());
  const dias = s => s ? Math.round((aFecha(s) - aFecha(HOY)) / 86400000) : null;
  const fCorta = s => s ? aFecha(s).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "numeric" }) : "";
  const cuando = d => d < 0 ? `hace ${-d} día${d === -1 ? "" : "s"}` : d === 0 ? "hoy" : d === 1 ? "mañana" : `en ${d} días`;
  const sumarMeses = (s, n) => { const d = aFecha(s); d.setMonth(d.getMonth() + n); return iso(d); };
  const eur = n => (Math.round(n * 100) / 100).toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €";
  const esLaborable = s => { const w = aFecha(s).getDay(); return w >= 1 && w <= 5; };
  const lunesDe = s => { const d = aFecha(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const mesDe = s => s.slice(0, 7);
  const plazo = m => m === 1 ? "el mes que viene" : m === 12 ? "dentro de un año" : m % 12 === 0 ? `dentro de ${m / 12} años` : `dentro de ${m} meses`;
  const id = t => String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) + "-" + Date.now().toString(36).slice(-4);

  /* ---------- Contenido fijo ---------- */
  const SEMILLAS_RECORDATORIOS = {
    coche: [
      { id: "coche-itv", titulo: "ITV", cadaMeses: 12, nota: "Tu coche es de 2006: pasa la ITV cada año." },
      { id: "coche-seguro", titulo: "Renovar el seguro", cadaMeses: 12, nota: "Mira la fecha de vencimiento en la póliza." },
      { id: "coche-impuesto", titulo: "Impuesto de circulación", cadaMeses: 12, nota: "Lo cobra el ayuntamiento una vez al año." },
      { id: "coche-revision", titulo: "Revisión y cambio de aceite", cadaMeses: 12, nota: "" },
      { id: "coche-v16", titulo: "Baliza V16: fin de la conexión", cadaMeses: 0, nota: "La fecha viene en la caja o en las instrucciones." }
    ],
    casa: [
      { id: "casa-humedad", titulo: "Revisar humedades y ventilar armarios", cadaMeses: 3, nota: "En un bajo conviene mirarlo a menudo, sobre todo en invierno." },
      { id: "casa-campana", titulo: "Limpiar el filtro de la campana", cadaMeses: 3, nota: "" },
      { id: "casa-desagues", titulo: "Limpiar desagües", cadaMeses: 6, nota: "" },
      { id: "casa-radiadores", titulo: "Purgar los radiadores", cadaMeses: 12, nota: "Antes de encender la calefacción." },
      { id: "casa-caldera", titulo: "Revisión de la caldera", cadaMeses: 12, nota: "" },
      { id: "casa-gas", titulo: "Inspección del gas", cadaMeses: 60, nota: "Si tienes gas natural, la inspección periódica es cada 5 años." }
    ]
  };
  const VACACIONES_INICIALES = ["2026-11-13", "2026-11-16", "2026-11-17", "2026-11-18", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-08", "2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"];
  const EN_EL_COCHE = [
    ["Obligatorio", [["perm", "Permiso de circulación (en la cartera sándwich)"], ["itv", "Tarjeta de la ITV"], ["v16", "Baliza V16"], ["chaleco", "Chaleco reflectante (al alcance, no en el maletero)"], ["rueda", "Rueda de repuesto con gato y llave, o kit antipinchazos"], ["carnet", "Tu carnet, cuando lo tengas"]]],
    ["Recomendado", [["seguro", "Justificante del seguro (no es obligatorio llevarlo)"], ["linterna", "Linterna"], ["cables", "Cables de batería o arrancador"]]]
  ];
  const MANIOBRAS = [
    ["previas", "Comprobaciones antes de arrancar"], ["incorporarse", "Incorporarse a la circulación"], ["carril", "Mantener el carril y cambiar de carril"],
    ["rotondas", "Rotondas"], ["cruces", "Cruces y prioridad"], ["senales", "Señales y semáforos"], ["peatones", "Peatones y ciclistas"],
    ["velocidad", "Velocidad adecuada"], ["distancia", "Distancia de seguridad"], ["adelantar", "Adelantamientos"], ["autovia", "Entrar y salir de la autovía"],
    ["sentido", "Cambio de sentido"], ["linea", "Aparcar en línea"], ["bateria", "Aparcar en batería"], ["atras", "Marcha atrás"],
    ["pendiente", "Arrancar en cuesta"], ["luces", "Luces"], ["eficiente", "Conducción eficiente"],
    ["volante", "Uso del volante"], ["marchas", "Cambiar de marcha (embrague)"], ["frenar", "Frenar y parar suave"], ["retrovisores", "Retrovisores"],
    ["intermitentes", "Intermitentes"], ["girar", "Girar a derecha e izquierda"], ["stop", "Stop y ceda el paso"], ["pasos", "Pasos de peatones"],
    ["ciudad", "Conducir por ciudad"], ["carretera", "Carretera convencional"], ["incorporaciones", "Carriles de incorporación"], ["semirrotondas", "Glorietas de varios carriles"],
    ["estrechos", "Calles estrechas y obstáculos"], ["parar", "Parar y estacionar"], ["salir_aparcado", "Salir de un aparcamiento"], ["bus_bici", "Carril bus y carril bici"],
    ["tunel", "Túneles"], ["noche", "Conducir de noche"], ["lluvia", "Lluvia o niebla"], ["recorrido", "Recorrido del examen"], ["simulacro", "Simulacro de examen"],
    ["instalacion", "Asiento, cinturón y espejos"], ["observacion", "Mirar antes de cada maniobra"], ["posicion", "Posición en la calzada"], ["anticipar", "Anticiparse y prever"],
    ["agentes", "Órdenes de los agentes"], ["mandos", "Limpiaparabrisas y otros mandos"], ["autonomia", "Conducir sin ayuda del profe"]
  ];
  /* Cómo califica la DGT: no apto con 1 eliminatoria, 2 deficientes, 1 deficiente + 5 leves o 10 leves. */
  const veredicto = c => { const e = +c.fE || 0, d = +c.fD || 0, l = +c.fL || 0; if (c.fE === undefined && c.fD === undefined && c.fL === undefined) return null; return (e >= 1 || d >= 2 || (d >= 1 && l >= 5) || l >= 10) ? "No apto" : "Apto"; };
  const NIVELES = ["Sin practicar", "Me cuesta", "Regular", "Lo domino"];   /* códigos antiguos 0-3: no cambiarlos */
  /* Opciones del desplegable, de peor a mejor: [código guardado, texto, color (0 gris, 1 rojo, 2 ámbar, 3 verde)] */
  const NIVELES_OPC = [[0, "Sin practicar", 0], [4, "Solo lo he visto", 0], [5, "Me cuesta mucho", 1], [1, "Me cuesta", 1], [6, "Lo voy pillando", 2], [2, "Regular", 2],
    [7, "Casi lo tengo", 2], [8, "Bien, con algún fallo", 3], [3, "Lo domino", 3], [9, "Listo para el examen", 3]];
  const colorNivel = n => (NIVELES_OPC.find(o => o[0] === n) || [0, "", 0])[2];
  const TIPOS_GASTO = ["Gasolina", "Taller", "ITV", "Seguro", "Impuestos", "Aparcamiento", "Otros"];
  const TIPOS_CANAL = ["Cuento", "Música para dormir"];
  const ZONAS_CASA = ["Salón", "Cocina", "Baño", "Dormitorio", "Entrada y pasillo", "Terraza o patio", "Toda la casa", "Otra"];
  const ESTADOS_CASA = [["idea", "Idea"], ["presupuesto", "Mirando precios"], ["marcha", "En marcha"], ["hecho", "Hecho"]];
  const ESTADOS_CANAL = [["idea", "Idea"], ["guion", "Por hacer (el ordenador)"], ["hecho", "Subido y programado"], ["publicado", "Publicado"]];
  const SECCIONES = [
    { id: "coche", nombre: "Coche" }, { id: "practico", nombre: "Práctico" },
    { id: "casa", nombre: "Casa" }, { id: "canal", nombre: "Canal" }
  ];

  /* ---------- Estado ---------- */
  const st = { rec: [], gastos: [], clases: [], canal: [], casa: [], ajustes: {}, exams: [], cargado: new Set() };
  let db = null, assets = null;
  const ajuste = k => st.ajustes[k] || {};
  const guardarAjuste = (k, datos) => { st.ajustes[k] = Object.assign({}, ajuste(k), datos); pintar(); return db && db.collection("ajustes").doc(k).set(st.ajustes[k]).catch(fallo); };
  const fallo = () => aviso("No se ha podido guardar. Vuelve a intentarlo.");
  function aviso(txt) { const n = $("#note"); if (n) { n.textContent = txt; n.hidden = !txt; } }

  /* ---------- Montaje en la página ---------- */
  function montar() {
    const nav = $(".tabs"), antes = nav.querySelector('[data-go="accesos"]');
    const secAccesos = $('[data-tab="accesos"]');
    SECCIONES.forEach(s => {
      const b = document.createElement("button");
      Object.assign(b, { type: "button", textContent: s.nombre });
      b.setAttribute("role", "tab"); b.dataset.go = s.id; b.setAttribute("aria-selected", "false");
      nav.insertBefore(b, antes);
      const sec = document.createElement("section");
      sec.dataset.tab = s.id; sec.hidden = true; sec.className = "mod";
      sec.innerHTML = `<h2>${s.nombre}</h2><div id="mod-${s.id}" class="mod-cuerpo"></div>`;
      secAccesos.parentNode.insertBefore(sec, secAccesos);
    });
    const tarjeta = document.createElement("div");
    tarjeta.className = "card avisos"; tarjeta.innerHTML = `<h3>Avisos</h3><div id="hoy-avisos" class="vacio">Mirando plazos…</div>`;
    $("#hoy").prepend(tarjeta);
    const vac = document.createElement("div");
    vac.className = "panel"; vac.id = "mod-vacaciones";
    $(".cal").appendChild(vac);
    const din = document.createElement("div");
    din.id = "mod-din-coche"; din.className = "mod-cuerpo";
    $('[data-tab="dinero"]').appendChild(din);
    let guardada = location.hash.slice(1);
    if (!guardada) { try { guardada = localStorage.getItem("panel-tab") || ""; } catch (e) {} }
    if (SECCIONES.some(s => s.id === guardada) && window.irA) window.irA(guardada, false);
  }

  /* ---------- Piezas comunes ---------- */
  function listaRecordatorios(grupo) {
    const rs = st.rec.filter(r => r.grupo === grupo).sort((a, b) => (a.proxima || "9999").localeCompare(b.proxima || "9999"));
    return `<ul class="recs">${rs.map(r => {
      const d = dias(r.proxima), cls = d === null ? "" : d < 0 ? "late" : d <= 30 ? "soon" : "";
      return `<li class="rec ${cls}" data-rec="${esc(r.id)}">
        <div class="rec-t"><strong>${esc(r.titulo)}</strong>${r.nota ? `<small>${esc(r.nota)}</small>` : ""}</div>
        <label class="rec-f"><span>${r.proxima ? cuando(d) : "Pon la fecha"}</span><input type="date" value="${esc(r.proxima || "")}" data-rec-fecha aria-label="Fecha de ${esc(r.titulo)}"></label>
        <div class="rec-a">${r.cadaMeses ? `<button type="button" class="mini" data-rec-hecho ${r.proxima ? "" : "disabled"}>Hecho → ${plazo(r.cadaMeses)}</button>` : ""}<button type="button" class="mini" data-rec-borrar aria-label="Quitar ${esc(r.titulo)}">Quitar</button></div>
      </li>`;
    }).join("")}</ul>
    <form class="mod-form" data-rec-nuevo="${grupo}"><input type="text" name="t" placeholder="Añadir otro recordatorio" maxlength="80" required><select name="m" aria-label="Cada cuánto"><option value="0">Una vez</option><option value="1">Cada mes</option><option value="3">Cada 3 meses</option><option value="6">Cada 6 meses</option><option value="12" selected>Cada año</option></select><button class="btn">Añadir</button></form>`;
  }
  function checklist(grupos) {
    const hecho = ajuste("maletero").hecho || {};
    return grupos.map(([titulo, items]) => `<div class="card"><h3>${esc(titulo)}</h3><ul class="checks">${items.map(([k, t]) =>
      `<li><label><input type="checkbox" data-maletero="${k}" ${hecho[k] ? "checked" : ""}> ${esc(t)}</label></li>`).join("")}</ul></div>`).join("");
  }

  /* ---------- Coche ---------- */
  function pintarCoche() {
    const mes = mesDe(HOY), delMes = st.gastos.filter(g => mesDe(g.fecha || "") === mes).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const total = delMes.reduce((s, g) => s + (+g.importe || 0), 0);
    $("#mod-coche").innerHTML = `
      <div class="card"><h3>Fechas del coche</h3>${listaRecordatorios("coche")}</div>
      <div class="cols">${checklist(EN_EL_COCHE)}</div>
      <div class="card"><h3>Gastos de este mes · ${eur(total)}</h3>
        <form class="mod-form" id="gasto-nuevo"><input type="date" name="f" value="${HOY}" aria-label="Fecha" required><select name="t" aria-label="Tipo">${TIPOS_GASTO.map(t => `<option>${t}</option>`).join("")}</select><input type="number" name="i" step="0.01" min="0" placeholder="€" aria-label="Importe" required><button class="btn">Apuntar</button></form>
        ${delMes.length ? `<ul class="filas">${delMes.map(g => `<li><span>${fCorta(g.fecha)}</span><span>${esc(g.tipo)}</span><b>${eur(+g.importe || 0)}</b><button type="button" class="mini" data-gasto-borrar="${esc(g.id)}" aria-label="Borrar gasto">✕</button></li>`).join("")}</ul>` : `<p class="note">Nada apuntado este mes.</p>`}
      </div>`;
  }

  /* ---------- Práctico ---------- */
  function pintarPractico() {
    const p = ajuste("practico"), niveles = nivelesActuales();
    const clases = st.clases.slice().sort((a, b) => ((b.fecha || "") + (b.hora || "")).localeCompare((a.fecha || "") + (a.hora || "")));
    const minutos = clases.reduce((s, c) => s + (+c.minutos || 0), 0);
    const gasto = clases.length * (+p.precio || 0);
    const pagadas = +p.pagadas || ((String(p.autoescuela || "").match(/(\d+)\s+clases pagadas/) || [])[1] ? +String(p.autoescuela).match(/(\d+)\s+clases pagadas/)[1] : 15);
    const restantes = pagadas - clases.length;
    const dEx = dias(p.examen);
    const ed = st.editClase ? st.clases.find(c => c.id === st.editClase) : null;
    const flojas = MANIOBRAS.filter(([k]) => colorNivel(niveles[k] || 0) === 1).concat(MANIOBRAS.filter(([k]) => [0, 4].includes(niveles[k] || 0)));
    $("#mod-practico").innerHTML = `
      <div class="hoy">
        <div class="card"><h3>Examen práctico</h3>
          ${p.examen ? `<div class="big${dEx <= 14 ? " soon" : ""}">${dEx < 0 ? "Hecho" : dEx === 0 ? "Hoy" : dEx === 1 ? "Mañana" : dEx + " días"}</div><div class="note">${esc(aFecha(p.examen).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }))}${p.hora ? " · " + esc(p.hora) : ""}</div>` : `<p class="note">Sin fecha todavía. Ponla cuando te la den.</p>`}
          <div class="campos2"><label>Fecha<input type="date" data-pr="examen" value="${esc(p.examen || "")}"></label><label>Hora<input type="time" data-pr="hora" value="${esc(p.hora || "")}"></label></div>
        </div>
        <div class="card"><h3>Mis clases</h3>
          <div class="cifras"><div><b>${clases.length}</b><span>clases apuntadas</span></div><div><b>${pagadas}</b><span>pagadas</span></div><div><b>${restantes}</b><span>quedan pagadas</span></div><div><b>${(minutos / 60).toLocaleString("es-ES", { maximumFractionDigits: 1 })}</b><span>horas</span></div></div>
          ${restantes <= 0 ? `<p class="note"><b>Sin clases pagadas restantes.</b> Habla con la autoescuela antes de la próxima.</p>` : restantes <= 2 ? `<p class="note"><b>Te quedan ${restantes} clase${restantes === 1 ? "" : "s"} pagada${restantes === 1 ? "" : "s"}.</b> Ve pensando si pagas más o pides fecha.</p>` : `<p class="note">Te quedan ${restantes} clases pagadas por usar.</p>`}
          ${(() => { const conF = clases.filter(veredicto); if (!conF.length) return ""; const u = conF.slice(0, 3); const aptos = u.filter(c => veredicto(c) === "Apto").length; return `<p class="note">Con las faltas de tus últimas ${u.length} clase${u.length > 1 ? "s" : ""} habrías sacado <b>apto en ${aptos} de ${u.length}</b>. Cuando salgas apta 3 seguidas, es buen momento para pedir fecha.</p>`; })()}
          <div class="campos2"><label>Autoescuela<input type="text" data-pr="autoescuela" value="${esc(p.autoescuela || "")}" placeholder="Nombre"></label><label>Clases pagadas<input type="number" step="1" min="0" data-pr="pagadas" value="${pagadas}"></label><label>€ por clase<input type="number" step="0.5" min="0" data-pr="precio" value="${esc(p.precio || "")}"></label></div>
        </div>
      </div>
      <div class="card" id="clase-card"><h3>${ed ? "Editar la clase del " + fCorta(ed.fecha) : "Apuntar una clase"}</h3>
        <form id="clase-nueva" class="clase-form"${ed ? ` data-editar="${esc(ed.id)}"` : ""}>
          <div class="campos2"><label>Día<input type="date" name="f" value="${esc(ed ? ed.fecha : HOY)}" required></label><label>Hora<input type="time" name="h" value="${esc(ed ? ed.hora || "" : "")}"></label><label>Duración<select name="m">${[[45, "45 min"], [60, "1 hora"], [90, "1 h 30"], [120, "2 horas"]].map(([m, tx]) => `<option value="${m}" ${(ed ? +ed.minutos : 60) === m ? "selected" : ""}>${tx}</option>`).join("")}</select></label></div>
          <fieldset><legend>Qué has practicado</legend><div class="chips">${MANIOBRAS.map(([k, t]) => `<label class="chip-c"><input type="checkbox" name="man" value="${k}" ${ed && (ed.maniobras || []).includes(k) ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div></fieldset>
          <label>Qué me ha dicho el profe / qué he fallado<textarea name="fallos" rows="2" maxlength="600" placeholder="p. ej. Miro poco el retrovisor antes de cambiar de carril">${esc(ed ? ed.fallos || "" : "")}</textarea></label>
          <fieldset><legend>Faltas que te ha marcado el profe (como en el examen)</legend><div class="campos2">${[["fE", "Eliminatorias"], ["fD", "Deficientes"], ["fL", "Leves"]].map(([k, tx]) => `<label>${tx}<input type="number" min="0" max="30" inputmode="numeric" name="${k}" value="${esc(ed && ed[k] !== undefined ? ed[k] : "")}" placeholder="0"></label>`).join("")}</div><p class="note">Suspendes con 1 eliminatoria, 2 deficientes, 1 deficiente y 5 leves, o 10 leves.</p></fieldset>
          <fieldset><legend>Cómo ha ido</legend><div class="chips">${["Bien", "Regular", "Mal"].map((t, i) => `<label class="chip-c"><input type="radio" name="ido" value="${t}" ${(ed ? ed.ido === t : i === 0) ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>
          <button class="btn">${ed ? "Guardar los cambios" : "Guardar la clase"}</button>${ed ? ` <button type="button" class="mini" data-clase-cancelar="1">Cancelar</button>` : ""}
        </form>
      </div>
      <div class="card"><h3>Cómo voy en cada maniobra</h3><p class="note">Elige en cada una cómo la llevas. Solo cambia si eliges otra opción, no al tocar sin querer.</p>
        <div class="niveles">${MANIOBRAS.map(([k, t]) => { const n = niveles[k] || 0; return `<label class="nivel n${colorNivel(n)}"><span>${esc(t)}</span><select data-man-sel="${k}">${NIVELES_OPC.map(([v, tx]) => `<option value="${v}" ${v === n ? "selected" : ""}>${tx}</option>`).join("")}</select></label>`; }).join("")}</div>
        ${flojas.length && clases.length ? `<p class="note">Para la próxima clase, pide practicar: ${flojas.slice(0, 3).map(([, t]) => esc(t.toLowerCase())).join(", ")}.</p>` : ""}
      </div>
      <div class="card"><h3>Últimas clases</h3>${clases.length ? `<ul class="clases">${clases.slice(0, 40).map((c, i) => `<li><div><strong>${clases.length - i}.ª · ${fCorta(c.fecha)}${c.hora ? " · " + esc(c.hora) : ""}</strong> · ${c.minutos} min${c.ido ? " · " + esc(c.ido) : ""}${veredicto(c) ? ` · <b class="${veredicto(c) === "Apto" ? "ok" : "ko"}">${veredicto(c)}</b> (${+c.fE || 0} E · ${+c.fD || 0} D · ${+c.fL || 0} L)` : ""}${!(c.maniobras || []).length && !c.fallos ? ` · <em>sin apuntar qué hiciste</em>` : ""}</div>${(c.maniobras || []).length ? `<small>${c.maniobras.map(k => esc((MANIOBRAS.find(m => m[0] === k) || [k, k])[1])).join(", ")}</small>` : ""}${c.fallos ? `<p>${esc(c.fallos)}</p>` : ""}<button type="button" class="mini" data-clase-editar="${esc(c.id)}">Editar</button> <button type="button" class="mini" data-clase-borrar="${esc(c.id)}">Borrar</button></li>`).join("")}</ul>` : `<p class="note">Todavía no has apuntado ninguna clase.</p>`}</div>
      <details class="card"><summary><h3 style="display:inline">Cómo se aprueba el práctico</h3></summary>
        <ul class="info"><li><b>Suspendes</b> con 1 falta eliminatoria, 2 deficientes o 10 leves.</li>
        <li><b>Eliminatorias típicas:</b> saltarte un stop o un semáforo en rojo, no ceder el paso, invadir el sentido contrario, subirte a la acera o que el examinador tenga que frenar.</li>
        <li><b>Deficientes típicas:</b> no mirar los retrovisores o no señalizar antes de un cambio de carril o de dirección, ir demasiado despacio sin motivo, no respetar la distancia de seguridad.</li>
        <li><b>Leves típicas:</b> calarse, titubear en una maniobra, colocarse mal en el carril, no quitar el intermitente.</li>
        <li>El teórico lo tienes aprobado; si quieres repasar señales y prioridades, tienes la tarea de volver a Almagro.</li></ul></details>`;
  }

  /* ---------- Casa ---------- */
  const fotoDe = f => (f && f.url) || "";
  function pintarCasa() {
    const activos = st.casa.filter(x => x.estado !== "hecho");
    const previsto = activos.reduce((s, x) => s + (+x.coste || 0), 0), gastado = st.casa.reduce((s, x) => s + (+x.gastado || 0), 0);
    const zonaFiltro = ajuste("casa").zona || "";
    const visibles = st.casa.filter(x => !zonaFiltro || x.zona === zonaFiltro);
    const foto = (x, k, texto) => `${fotoDe(x[k]) ? `<img src="${esc(fotoDe(x[k]))}" alt="${texto}" loading="lazy">` : ""}${assets ? `<label class="mini">${fotoDe(x[k]) ? "Cambiar" : "Añadir"} foto ${texto.toLowerCase()}<input type="file" accept="image/*" data-casa-foto="${k}" hidden></label>` : ""}`;
    const ikeaHecho = ajuste("cocinaIkea").hecho || {};
    const ikeaItems = [["techo","Medir alto del techo"],["ventana","Medir ventanal y alféizar"],["columna","Medir ancho y fondo de la columna junto a la lavadora"],["lavadora","Medir ancho de la lavadora"],["placa","Confirmar si placa y horno son 79 cm de ancho"],["agua","Apuntar agua, desagüe, gas y enchufes desde una esquina"],["fotos","Fotos de cocina y del azulejo bajo el revestimiento"],["revestimiento","Quitar revestimiento de madera antes de medir/montar IKEA"],["electro","Preguntar si IKEA reconecta tus electrodomésticos"],["presupuesto","Presupuesto orientativo gama media: 4.600–6.400 € todo incluido"]];
    $("#mod-casa").innerHTML = `
      <div class="card"><h3>Cocina IKEA</h3>
        <p class="note">${dias("2026-12-17") >= 0 ? "Llamada IKEA Barakaldo: jueves 17/12 a las 10:45, por teléfono. No ven la cocina ese día; el diseño se hace después en tienda." : "Checklist de la cocina nueva. Solo muebles, encimera y montaje; suelo y electrodomésticos se quedan."}</p>
        <ul class="checks">${ikeaItems.map(([k,t])=>`<li><label><input type="checkbox" data-ikea="${k}" ${ikeaHecho[k]?"checked":""}> ${esc(t)}</label></li>`).join("")}</ul>
        <p class="note">Medidas ya apuntadas: 217 cm de encimera de la puerta a la pared, 60 cm de fondo, 247 cm de la columna a la otra pared.</p>
      </div>
      <div class="card"><h3>Resumen</h3><div class="cifras">${ESTADOS_CASA.map(([k, t]) => `<div><b>${st.casa.filter(x => (x.estado || "idea") === k).length}</b><span>${t}</span></div>`).join("")}</div>
        <div class="cifras"><div><b>${eur(previsto)}</b><span>previsto en lo pendiente</span></div><div><b>${eur(gastado)}</b><span>gastado en total</span></div></div></div>
      <div class="card"><h3>Nueva idea</h3><form class="mod-form casa-form" id="casa-nuevo"><input type="text" name="t" placeholder="Qué quieres hacer, p. ej. Estantería en el baño" maxlength="140" required><select name="z" aria-label="Zona">${ZONAS_CASA.map(z => `<option>${z}</option>`).join("")}</select><input type="number" name="c" min="0" step="1" placeholder="€ aprox." aria-label="Coste aproximado"><button class="btn">Añadir</button></form></div>
      <div class="chips">${["", ...ZONAS_CASA].map(z => `<button type="button" class="chip-v${z === zonaFiltro ? "" : " pasado"}" data-casa-zona="${esc(z)}">${z || "Todas"}</button>`).join("")}</div>
      <div class="cols">${ESTADOS_CASA.map(([k, nombre]) => { const xs = visibles.filter(x => (x.estado || "idea") === k).sort((a, b) => (b.t || 0) - (a.t || 0)); return `<div class="card"><h3>${nombre} · ${xs.length}</h3>${xs.length ? `<ul class="canal">${xs.map(x => `<li data-casa="${esc(x.id)}"><strong>${esc(x.titulo)}</strong><small>${esc(x.zona || "")}${x.coste ? " · unos " + eur(+x.coste) : ""}${x.gastado ? " · gastado " + eur(+x.gastado) : ""}</small>
          <div class="campos2"><select data-casa-campo="estado" aria-label="Estado">${ESTADOS_CASA.map(([v, t]) => `<option value="${v}" ${v === (x.estado || "idea") ? "selected" : ""}>${t}</option>`).join("")}</select><input type="number" min="0" step="1" data-casa-campo="gastado" value="${esc(x.gastado || "")}" placeholder="€ gastado" aria-label="Gastado"></div>
          <textarea rows="2" data-casa-campo="nota" placeholder="Medidas, dónde comprarlo, enlaces…" aria-label="Notas">${esc(x.nota || "")}</textarea>
          <div class="fotos">${foto(x, "antes", "Antes")}${foto(x, "despues", "Después")}</div>
          <button type="button" class="mini" data-casa-borrar>Quitar</button></li>`).join("")}</ul>` : `<p class="note">Nada.</p>`}</div>`; }).join("")}</div>
      <div class="card"><h3>Mantenimiento</h3>${listaRecordatorios("casa")}</div>`;
  }
  async function fotoCasa(input) {
    const x = st.casa.find(c => c.id === input.closest("[data-casa]").dataset.casa), k = input.dataset.casaFoto;
    if (!x || !input.files[0] || !assets) return;
    try {
      const r = await assets.upload(input.files[0]), viejo = x[k] && x[k].id;
      x[k] = { id: r.id, url: r.url }; pintar();
      await col("casa_proyectos").doc(x.id).update({ [k]: x[k] });
      if (viejo) assets.delete(viejo).catch(() => {});
    } catch (e) { aviso("No se ha podido subir la foto."); }
  }

  /* ---------- Canal ---------- */
  const estadoCanal = c => {
    const e = c.estado || "idea";
    if (e === "hecho" && c.fecha && c.fecha < HOY) return "publicado";
    if (e === "publicado" && c.fecha && c.fecha >= HOY) return "hecho";
    return e;
  };
  const nombreCanal = c => (ESTADOS_CANAL.find(e => e[0] === estadoCanal(c)) || ["", ""])[1];
  function pintarCanal() {
    const lunes = lunesDe(HOY), domingo = iso(new Date(aFecha(lunes).getTime() + 6 * 86400000));
    const estaSemana = st.canal.filter(c => c.fecha && c.fecha >= lunes && c.fecha <= domingo);
    const orden = (a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999");
    const conteoCanal = ESTADOS_CANAL.map(([k,t])=>t+": "+st.canal.filter(c=>estadoCanal(c)===k).length).join(" · ");
    $("#mod-canal").innerHTML = `
      <div class="card"><h3>Resumen</h3><p class="note">${esc(conteoCanal)}. Si la fecha ya pasó y estaba programado, cuenta como publicado; si la fecha es futura, cuenta como programado aunque ponga publicado.</p></div>
      <div class="card"><h3>Sale esta semana (${fCorta(lunes)} – ${fCorta(domingo)})</h3>${estaSemana.length ? `<ul class="filas">${estaSemana.sort(orden).map(c => `<li><span>${fCorta(c.fecha)}</span><span>${esc(c.titulo)}</span><b>${esc(nombreCanal(c))}</b></li>`).join("")}</ul>` : `<p class="note">No tienes nada con fecha esta semana. Pon fecha a una idea para no saltarte la publicación semanal.</p>`}</div>
      <div class="card"><h3>Próximos 30 días</h3>${(() => { const fin = iso(new Date(aFecha(HOY).getTime() + 30 * 86400000)); const xs = st.canal.filter(c => c.fecha && c.fecha >= HOY && c.fecha <= fin).sort(orden); return xs.length ? `<ul class="filas">${xs.map(c => `<li><span>${fCorta(c.fecha)}</span><span>${esc(c.titulo)}</span><b>${estadoCanal(c) === "hecho" ? "✓ Programado" : estadoCanal(c) === "guion" ? "Por hacer" : esc(nombreCanal(c))}</b></li>`).join("")}</ul>` : `<p class="note">Nada en los próximos 30 días.</p>`; })()}</div>
      <div class="card"><h3>Nueva idea</h3><form class="mod-form" id="canal-nuevo"><input type="text" name="t" placeholder="Título del cuento o del vídeo" maxlength="120" required><select name="tipo" aria-label="Tipo">${TIPOS_CANAL.map(t => `<option>${t}</option>`).join("")}</select><button class="btn">Añadir</button></form></div>
      <div class="cols">${ESTADOS_CANAL.map(([k, nombre]) => { const xs = st.canal.filter(c => estadoCanal(c) === k).sort(orden); return `<div class="card"><h3>${nombre} · ${xs.length}</h3>${xs.length ? `<ul class="canal">${xs.map(c => `<li data-canal="${esc(c.id)}"><strong>${esc(c.titulo)}</strong><small>${esc(c.tipo || "")}</small><div class="campos2"><input type="date" value="${esc(c.fecha || "")}" data-canal-fecha aria-label="Fecha de publicación"><select data-canal-estado aria-label="Estado">${ESTADOS_CANAL.map(([v, t]) => `<option value="${v}" ${v === estadoCanal(c) ? "selected" : ""}>${t}</option>`).join("")}</select></div><button type="button" class="mini" data-canal-borrar>Quitar</button></li>`).join("")}</ul>` : `<p class="note">Nada.</p>`}</div>`; }).join("")}</div>`;
  }

  /* ---------- Vacaciones (en Calendario) ---------- */
  const diasVacaciones = () => (ajuste("vacaciones").dias || []).slice().sort();
  const examenesSinVacaciones = () => st.exams.filter(e => e.examen && dias(e.examen) >= 0 && !/^\s*(cerrad|no me presento)/i.test(e.estado || "") && esLaborable(e.examen) && !diasVacaciones().includes(e.examen)).sort((a, b) => a.examen.localeCompare(b.examen));
  function pintarVacaciones() {
    const ds = diasVacaciones(), anio = HOY.slice(0, 4), libres = examenesSinVacaciones();
    $("#mod-vacaciones").innerHTML = `<div class="day-title">Vacaciones ${anio}</div>
      <p class="note">${ds.filter(d => d.startsWith(anio)).length} días apuntados este año. Toca un día para quitarlo.</p>
      <div class="chips">${ds.map(d => `<button type="button" class="chip-v${d < HOY ? " pasado" : ""}" data-vac="${d}">${fCorta(d)}</button>`).join("")}</div>
      <form class="mod-form" id="vac-nuevo"><input type="date" name="f" required aria-label="Día de vacaciones"><button class="btn">Añadir día</button></form>
      ${libres.length ? `<div class="plazo-hoy">Exámenes en día de trabajo: ${libres.map(e => `${esc(e.organismo)} (${fCorta(e.examen)})`).join(", ")}. Pide el día o el permiso.</div>` : ""}`;
  }

  /* ---------- Dinero ---------- */
  function pintarDinero() {
    const mes = mesDe(HOY), p = ajuste("practico");
    const coche = st.gastos.filter(g => mesDe(g.fecha || "") === mes).reduce((s, g) => s + (+g.importe || 0), 0);
    const clases = st.clases.filter(c => mesDe(c.fecha || "") === mes).length * (+p.precio || 0);
    $("#mod-din-coche").innerHTML = `<div class="card"><h3>Coche este mes</h3><div class="cifras"><div><b>${eur(coche)}</b><span>gastos del coche</span></div><div><b>${p.precio ? eur(clases) : "—"}</b><span>clases del práctico</span></div></div><button type="button" class="mini" data-go="coche">Ver Coche</button></div>`;
  }

  /* ---------- Avisos de Hoy ---------- */
  function pintarAvisos() {
    const el = $("#hoy-avisos"), out = [];
    st.exams.forEach(e => { const f = e.ficha || {}, d = dias(f.impugnar_hasta); if (d !== null && d >= 0) out.push({ d, txt: `${f.impugnar_txt || "Reclamar"} · ${e.organismo}: hasta el ${fCorta(f.impugnar_hasta)} (${cuando(d)})` }); });
    st.rec.filter(r => SEMILLAS_RECORDATORIOS[r.grupo]).forEach(r => { const d = dias(r.proxima); if (d !== null && d <= 30) out.push({ d, txt: `${r.titulo}: ${cuando(d)}`, ir: r.grupo }); });
    examenesSinVacaciones().filter(e => dias(e.examen) <= 45).forEach(e => out.push({ d: dias(e.examen), txt: `${e.organismo} es el ${fCorta(e.examen)}, día de trabajo: pide el día`, ir: "cal" }));
    const p = ajuste("practico"), dEx = dias(p.examen);
    if (dEx !== null && dEx >= 0 && dEx <= 30) out.push({ d: dEx, txt: `Examen práctico del carnet ${cuando(dEx)}`, ir: "practico" });
    const lunes = lunesDe(HOY), domingo = iso(new Date(aFecha(lunes).getTime() + 6 * 86400000));
    st.canal.forEach(c => { const d = dias(c.fecha); if (d !== null && d >= 0 && d <= 2 && estadoCanal(c) !== "publicado") out.push({ d, txt: `Canal: sale «${c.titulo}»${estadoCanal(c) === "hecho" ? " (ya programado, 21:00)" : " (el ordenador aún lo está haciendo)"}`, ir: "canal" }); });
    const pagadasAv = +p.pagadas || 15, restantesAv = pagadasAv - st.clases.length;
    if (st.cargado.has("clases") && restantesAv <= 2) out.push({ d: 3, txt: restantesAv <= 0 ? "Práctico: sin clases pagadas restantes" : `Práctico: te quedan ${restantesAv} clase(s) pagada(s)`, ir: "practico" });
    const dIkea = dias("2026-12-17");
    if (dIkea !== null && dIkea >= 0 && dIkea <= 7) out.push({ d: dIkea, txt: "IKEA cocina: llamada 17/12 10:45, mide lo que falta", ir: "casa" });
    if (st.cargado.has("canal") && !st.canal.some(c => c.fecha && c.fecha >= lunes && c.fecha <= domingo)) out.push({ d: 7, txt: "Canal: nada con fecha esta semana", ir: "canal" });
    out.sort((a, b) => a.d - b.d);
    el.className = out.length ? "" : "vacio";
    el.innerHTML = out.length ? `<ul>${out.map(a => `<li><span class="w ${a.d < 0 ? "late" : a.d <= 2 ? "late" : a.d <= 7 ? "soon" : ""}">${a.d < 0 ? "Pasado" : a.d === 0 ? "Hoy" : a.d === 1 ? "Mañana" : a.d + " d"}</span><span>${esc(a.txt)}${a.ir ? ` <button type="button" class="mini" data-go="${a.ir}">Ver</button>` : ""}</span></li>`).join("")}</ul>` : "Nada urgente.";
  }

  function pintar() {
    pintarCoche(); pintarPractico(); pintarCasa(); pintarCanal(); pintarVacaciones(); pintarDinero(); pintarAvisos();
  }

  /* ---------- Acciones ---------- */
  const col = n => db.collection(n);
  function enlazar() {
    document.addEventListener("change", ev => {
      const t = ev.target;
      if (t.matches("[data-rec-fecha]")) { const r = st.rec.find(x => x.id === t.closest("[data-rec]").dataset.rec); if (r) { r.proxima = t.value; col("recordatorios").doc(r.id).update({ proxima: t.value }).catch(fallo); pintar(); } }
      else if (t.matches("[data-ikea]")) { const h = Object.assign({}, ajuste("cocinaIkea").hecho); h[t.dataset.ikea] = t.checked; guardarAjuste("cocinaIkea", { hecho: h }); }
      else if (t.matches("[data-maletero]")) { const h = Object.assign({}, ajuste("maletero").hecho); h[t.dataset.maletero] = t.checked; guardarAjuste("maletero", { hecho: h }); }
      else if (t.matches("[data-man-sel]")) guardarNivel(t.dataset.manSel, +t.value);
      else if (t.matches("[data-pr]")) guardarAjuste("practico", { [t.dataset.pr]: t.value.trim() });
      else if (t.matches("[data-casa-campo]")) { const x = st.casa.find(c => c.id === t.closest("[data-casa]").dataset.casa); if (!x) return; const k = t.dataset.casaCampo, v = k === "gastado" ? (+t.value || 0) : t.value; x[k] = v; col("casa_proyectos").doc(x.id).update({ [k]: v }).catch(fallo); if (k !== "nota") pintar(); }
      else if (t.matches("[data-casa-foto]")) fotoCasa(t);
      else if (t.matches("[data-canal-fecha],[data-canal-estado]")) { const c = st.canal.find(x => x.id === t.closest("[data-canal]").dataset.canal); if (!c) return; const k = t.matches("[data-canal-fecha]") ? "fecha" : "estado"; c[k] = t.value; col("canal").doc(c.id).update({ [k]: t.value }).catch(fallo); pintar(); }
    });
    document.addEventListener("click", ev => {
      const t = ev.target.closest("button"); if (!t) return;
      const recEl = t.closest("[data-rec]");
      if (t.matches("[data-rec-hecho]") && recEl) { const r = st.rec.find(x => x.id === recEl.dataset.rec); if (r && r.proxima) { r.proxima = sumarMeses(r.proxima < HOY ? HOY : r.proxima, r.cadaMeses); col("recordatorios").doc(r.id).update({ proxima: r.proxima }).catch(fallo); pintar(); } }
      else if (t.matches("[data-rec-borrar]") && recEl) confirmarYBorrar(t, "recordatorios", recEl.dataset.rec, "rec");
      else if (t.dataset.gastoBorrar) confirmarYBorrar(t, "coche_gastos", t.dataset.gastoBorrar, "gastos");
      else if (t.dataset.claseEditar) { st.editClase = t.dataset.claseEditar; pintar(); const c = document.getElementById("clase-card"); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); }
      else if (t.dataset.claseCancelar) { st.editClase = null; pintar(); }
      else if (t.dataset.claseBorrar) confirmarYBorrar(t, "practico_clases", t.dataset.claseBorrar, "clases");
      else if (t.matches("[data-casa-borrar]")) confirmarYBorrar(t, "casa_proyectos", t.closest("[data-casa]").dataset.casa, "casa");
      else if (t.dataset.casaZona !== undefined) guardarAjuste("casa", { zona: t.dataset.casaZona });
      else if (t.matches("[data-canal-borrar]")) confirmarYBorrar(t, "canal", t.closest("[data-canal]").dataset.canal, "canal");
      else if (t.dataset.vac) guardarAjuste("vacaciones", { dias: diasVacaciones().filter(d => d !== t.dataset.vac) });
    });
    document.addEventListener("submit", ev => {
      const f = ev.target, v = n => (f.elements[n] ? f.elements[n].value.trim() : "");
      if (f.dataset.recNuevo) { ev.preventDefault(); añadir("recordatorios", "rec", { grupo: f.dataset.recNuevo, titulo: v("t"), cadaMeses: +v("m"), proxima: "", nota: "" }, v("t")); f.reset(); }
      else if (f.id === "gasto-nuevo") { ev.preventDefault(); añadir("coche_gastos", "gastos", { fecha: v("f"), tipo: v("t"), importe: +v("i") }, "gasto"); f.elements.i.value = ""; }
      else if (f.id === "clase-nueva" && f.dataset.editar) { ev.preventDefault(); const c = st.clases.find(x => x.id === f.dataset.editar); if (!c) return; const d = { fecha: v("f"), hora: v("h"), minutos: +v("m"), maniobras: [...f.querySelectorAll("[name=man]:checked")].map(x => x.value), fallos: v("fallos"), ido: (f.querySelector("[name=ido]:checked") || {}).value || "" }; ["fE", "fD", "fL"].forEach(k => { if (v(k) !== "") d[k] = +v(k); else delete c[k]; }); Object.assign(c, d); st.editClase = null; pintar(); col("practico_clases").doc(c.id).set(d).catch(fallo); }
      else if (f.id === "clase-nueva") { ev.preventDefault(); const nd = { fecha: v("f"), hora: v("h"), minutos: +v("m"), maniobras: [...f.querySelectorAll("[name=man]:checked")].map(x => x.value), fallos: v("fallos"), ido: (f.querySelector("[name=ido]:checked") || {}).value || "" }; ["fE", "fD", "fL"].forEach(k => { if (v(k) !== "") nd[k] = +v(k); }); añadir("practico_clases", "clases", nd, "clase"); }
      else if (f.id === "casa-nuevo") { ev.preventDefault(); añadir("casa_proyectos", "casa", { titulo: v("t"), zona: v("z"), coste: +v("c") || 0, gastado: 0, estado: "idea", nota: "", t: Date.now() }, v("t")); f.reset(); }
      else if (f.id === "canal-nuevo") { ev.preventDefault(); añadir("canal", "canal", { titulo: v("t"), tipo: v("tipo"), estado: "idea", fecha: "" }, v("t")); f.reset(); }
      else if (f.id === "vac-nuevo") { ev.preventDefault(); const d = v("f"); if (d && !diasVacaciones().includes(d)) guardarAjuste("vacaciones", { dias: diasVacaciones().concat(d) }); }
    });
  }
  /* Niveles de maniobra: cada uno se guarda en su propio campo (n_<maniobra>) y se fusiona en Google,
     así dos cambios seguidos no se pisan aunque lleguen desordenados. Mientras Google no confirma,
     el valor elegido manda sobre lo que llegue en una recarga (antes se «cambiaban solos»). */
  const pendNivel = {};
  function nivelesActuales() {
    const a = ajuste("maniobras"), n = Object.assign({}, a.nivel || {});
    Object.keys(a).forEach(f => { if (f.indexOf("n_") === 0) n[f.slice(2)] = +a[f]; });
    Object.keys(pendNivel).forEach(k => { n[k] = pendNivel[k].v; });
    return n;
  }
  function guardarNivel(k, v) {
    const marca = { v, t: Date.now() }; pendNivel[k] = marca;
    st.ajustes.maniobras = Object.assign({}, ajuste("maniobras"), { ["n_" + k]: v }); pintar();
    if (!db) return;
    db.collection("ajustes").doc("maniobras").update({ ["n_" + k]: v })
      .then(() => setTimeout(() => { if (pendNivel[k] === marca) { delete pendNivel[k]; pintar(); } }, 20000))
      .catch(() => { if (pendNivel[k] === marca) delete pendNivel[k]; fallo(); pintar(); });
  }
  function añadir(coleccion, clave, datos, base) {
    const nuevo = Object.assign({ id: id(base) }, datos);
    st[clave].push(nuevo); pintar();
    const { id: _, ...resto } = nuevo;
    col(coleccion).doc(nuevo.id).set(resto).catch(() => { st[clave] = st[clave].filter(x => x !== nuevo); pintar(); fallo(); });
  }
  /* Dos toques para borrar: el primero pide confirmación. */
  function confirmarYBorrar(boton, coleccion, docId, clave) {
    if (boton.dataset.seguro !== "1") { boton.dataset.seguro = "1"; boton.textContent = "¿Seguro?"; setTimeout(() => { if (boton.isConnected) { boton.dataset.seguro = ""; pintar(); } }, 3000); return; }
    st[clave] = st[clave].filter(x => x.id !== docId); pintar();
    col(coleccion).doc(docId).delete().catch(fallo);
  }

  /* ---------- Datos ---------- */
  function escuchar(coleccion, clave, alCargar) {
    col(coleccion).onSnapshot(snap => {
      st[clave] = snap.docs.filter(d => d.exists).map(d => Object.assign({ id: d.id }, d.data() || {}));
      const primera = !st.cargado.has(clave); st.cargado.add(clave);
      if (primera && alCargar) alCargar();
      pintar();
    }, () => {});
  }
  async function sembrar() {
    const hechas = ajuste("semillas");
    for (const grupo of Object.keys(SEMILLAS_RECORDATORIOS)) {
      if (hechas["rec_" + grupo]) continue;
      await guardarAjuste("semillas", { ["rec_" + grupo]: true });
      SEMILLAS_RECORDATORIOS[grupo].filter(x => !st.rec.some(r => r.id === x.id)).forEach(({ id: rid, ...datos }) => {
        const doc = Object.assign({ grupo, proxima: "" }, datos);
        st.rec.push(Object.assign({ id: rid }, doc)); col("recordatorios").doc(rid).set(doc).catch(() => {});
      });
    }
    if (!ajuste("vacaciones").dias && !hechas.vacaciones) { await guardarAjuste("semillas", { vacaciones: true }); guardarAjuste("vacaciones", { dias: VACACIONES_INICIALES }); }
    pintar();
  }
  async function iniciar() {
    montar(); enlazar(); pintar();
    try { db = window.claude && window.claude.use ? await window.claude.use("db") : null; } catch (e) { db = null; }
    if (!db) { $("#hoy-avisos").textContent = "Sin conexión con tus datos."; return; }
    const ajustesListos = new Promise(res => escuchar("ajustes", "ajustes_lista", res));
    escuchar("examenes", "exams");
    escuchar("coche_gastos", "gastos");
    escuchar("practico_clases", "clases");
    escuchar("canal", "canal");
    escuchar("casa_proyectos", "casa");
    try { assets = window.claude.use ? await window.claude.use("assets") : null; } catch (e) { assets = null; }
    await ajustesListos;
    escuchar("recordatorios", "rec", sembrar);
  }
  /* La colección «ajustes» llega como lista; se guarda también como mapa para leerla por clave. */
  Object.defineProperty(st, "ajustes_lista", { set(lista) { st.ajustes = {}; lista.forEach(d => { const { id: k, ...v } = d; st.ajustes[k] = v; }); }, get() { return Object.keys(st.ajustes).map(k => Object.assign({ id: k }, st.ajustes[k])); } });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
