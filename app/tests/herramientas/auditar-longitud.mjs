// Auditoría de longitud de opciones (bloque estructural, 14/12/2026).
//
// Problema: la respuesta correcta es la opción más larga en el 53-89 % de las
// preguntas según banco, así que se puede acertar por longitud sin saber.
// Alcance de este mecanismo: NO reescribe preguntas (los bancos data/*.js son
// generados desde build/ y cada oposición tiene su bloque en paralelo).
// Sirve para medir por banco y sacar la lista de peores casos para que cada
// bloque iguale los distractores en su fuente. Criterio de «peor caso»:
// correcta de 60+ caracteres y 1,5x más larga que el distractor más largo
// (se excluyen opciones cortas tipo números, donde la longitud no delata).
//
// Uso: node app/tests/herramientas/auditar-longitud.mjs [--peores N]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const aqui = dirname(fileURLToPath(import.meta.url));
const datosDir = join(aqui, "..", "data");
const ctx = { OPOSICIONES: [] };
vm.createContext(ctx);
// Orden de carga = el de index.html (sin resúmenes ni supuestos).
const html = readFileSync(join(aqui, "..", "index.html"), "utf8");
const orden = [...html.matchAll(/src="data\/([\w-]+)\.js"/g)].map(m => m[1])
  .filter(n => !n.startsWith("resumenes") && !n.startsWith("supuestos"));
for (const n of orden) vm.runInContext(readFileSync(join(datosDir, n + ".js"), "utf8"), ctx);

// Preguntas propias únicas por clave global (sin resolver incluye: cada
// pregunta se arregla una vez, en su banco de origen).
const vistas = new Map();
for (const o of ctx.OPOSICIONES)
  for (const t of o.temas)
    for (const p of t.preguntas) {
      const k = o.id + "/" + p.id;
      if (!vistas.has(k)) vistas.set(k, { banco: o.id, k, p });
    }

const porBanco = new Map();
const peores = [];
for (const { banco, k, p } of vistas.values()) {
  const ck = p.c || 0;
  const lens = p.o.map(x => x.length);
  const max = Math.max(...lens);
  const esMasLarga = lens[ck] === max && lens.filter(x => x === max).length === 1;
  const b = porBanco.get(banco) || { n: 0, masLarga: 0 };
  b.n++; if (esMasLarga) b.masLarga++;
  porBanco.set(banco, b);
  const distractorMax = Math.max(...lens.filter((_, i) => i !== ck));
  if (lens[ck] >= 60 && lens[ck] / distractorMax >= 1.5)
    peores.push({ k, ratio: lens[ck] / distractorMax, cl: lens[ck], dm: distractorMax, q: p.q });
}

let tot = 0, totML = 0;
for (const [banco, b] of porBanco) {
  tot += b.n; totML += b.masLarga;
  console.log(`${banco}: ${b.n} propias, correcta más larga ${b.masLarga} (${Math.round(100 * b.masLarga / b.n)} %)`);
}
console.log(`TOTAL: ${tot} propias únicas, correcta más larga ${totML} (${(100 * totML / tot).toFixed(1)} %)`);
console.log(`Peores casos (correcta >=60 caracteres y >=1,5x el distractor más largo): ${peores.length}`);

const n = Number((process.argv.find(a => a.startsWith("--peores")) || "").split("=")[1]) ||
  (process.argv.includes("--peores") ? Number(process.argv[process.argv.indexOf("--peores") + 1]) : 0);
if (n > 0) {
  peores.sort((a, b) => b.ratio - a.ratio);
  for (const x of peores.slice(0, n))
    console.log(`${x.ratio.toFixed(2)}x ${x.k} (${x.cl}/${x.dm}) ${x.q.slice(0, 90)}`);
}
