// Gráficas sencillas en SVG
const pesos = n => "$" + Math.round(n).toLocaleString("es-MX");
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const mesCorto = m => `${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}`;

function svg(tipo, atributos, texto) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tipo);
  for (const k in atributos) e.setAttribute(k, atributos[k]);
  if (texto != null) e.textContent = texto;
  return e;
}
const titulo = texto => svg("title", {}, texto);

// series: [{ nombre, color, puntos: [{ mes, importe }] }]
function lineas(caja, series) {
  const meses = [...new Set(series.flatMap(s => s.puntos.map(p => p.mes)))].sort();
  const W = caja.clientWidth, H = 270, izq = 58, der = 12, arr = 12, aba = 28;
  const max = Math.ceil(Math.max(...series.flatMap(s => s.puntos.map(p => p.importe))) / 10000) * 10000;
  const paso = max > 40000 ? 20000 : 10000;
  const X = m => izq + meses.indexOf(m) * (W - izq - der) / (meses.length - 1);
  const Y = v => H - aba - v / max * (H - arr - aba);
  const s = svg("svg", { height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": series.map(x => x.nombre).join(" y ") + " por mes" });
  for (let v = 0; v <= max; v += paso)
    s.append(svg("line", { x1: izq, x2: W - der, y1: Y(v), y2: Y(v), stroke: "var(--linea)" }),
      svg("text", { x: izq - 8, y: Y(v) + 4, "text-anchor": "end" }, v ? `$${v / 1000} mil` : "$0"));
  const salto = meses.length <= 12 ? (W < 560 ? 3 : 1) : 12;
  meses.forEach((m, i) => {
    if (i % salto === 0) s.append(svg("text", { x: X(m), y: H - 6, "text-anchor": "middle" }, meses.length <= 12 ? MESES[+m.slice(5) - 1] : m.slice(0, 4)));
  });
  for (const { color, puntos } of series)
    s.append(svg("polyline", { points: puntos.map(p => `${X(p.mes)},${Y(p.importe)}`).join(" "), fill: "none", stroke: color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
  // Franja invisible por mes: al pasar el cursor muestra los valores
  const ancho = (W - izq - der) / (meses.length - 1);
  for (const m of meses) {
    const g = svg("g", { class: "franja" });
    const filas = series.flatMap(x => { const p = x.puntos.find(q => q.mes === m); return p ? [{ ...x, valor: p.importe }] : []; });
    g.append(titulo(`${mesCorto(m)}\n${filas.map(f => `${f.nombre}: ${pesos(f.valor)}`).join("\n")}`),
      svg("rect", { x: X(m) - ancho / 2, y: 0, width: ancho, height: H, fill: "transparent" }));
    for (const f of filas) g.append(svg("circle", { cx: X(m), cy: Y(f.valor), r: 4.5, fill: f.color, stroke: "var(--sup)", "stroke-width": 2 }));
    s.append(g);
  }
  caja.replaceChildren(s);
}

function barras(caja, filas, formato = pesos) {
  const W = caja.clientWidth, alto = 36, izq = 128, der = 74, max = Math.max(...filas.map(f => f.valor));
  const s = svg("svg", { height: filas.length * alto, viewBox: `0 0 ${W} ${filas.length * alto}`, role: "img", "aria-label": filas.map(f => `${f.nombre}: ${formato(f.valor)}`).join(", ") });
  filas.forEach((f, i) => {
    const y = i * alto, w = Math.max(6, (W - izq - der) * f.valor / max);
    s.append(svg("text", { x: izq - 10, y: y + 22, "text-anchor": "end" }, f.nombre),
      svg("rect", { x: izq, y: y + 9, width: w, height: 18, rx: 4, fill: "var(--s1)" }),
      svg("rect", { x: izq, y: y + 9, width: 4, height: 18, fill: "var(--s1)" }),
      svg("text", { class: "v", x: izq + w + 8, y: y + 22 }, formato(f.valor)));
  });
  caja.replaceChildren(s);
}
