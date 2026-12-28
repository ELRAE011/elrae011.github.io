// Explorador de afluencia del Metro. Se usa completo en index.html y resumido en el portafolio.
const COLORES_LINEA = { 1: "#e0508f", 2: "#0067b1", 3: "#a89a1f", 4: "#59b5a8", 5: "#f2c500", 6: "#d8232a", 7: "#e87722", 8: "#0a8f4e", 9: "#6b3f2e", 12: "#b99a3c", A: "#8c2a8c", B: "#8a949b" };
const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

function nuevo(tipo, atributos = {}, ...hijos) {
  const e = document.createElement(tipo);
  for (const [k, v] of Object.entries(atributos)) k.startsWith("on") ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...hijos.flat());
  return e;
}
const numero = n => Math.round(n).toLocaleString("es-MX");
const corto = n => n >= 1e6 ? `${+(n / 1e6).toFixed(1)} M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)} mil` : String(Math.round(n));
// Las fechas se manejan en UTC para que el horario no las recorra
const sumarDias = (fecha, n) => new Date(Date.parse(fecha) + n * 864e5).toISOString().slice(0, 10);
const texto = (fecha, opciones) => new Date(fecha).toLocaleDateString("es-MX", { timeZone: "UTC", ...opciones });
const LARGA = { weekday: "long", day: "numeric", month: "long", year: "numeric" };

function graficaLineas(caja, { series, banda, marcas, etiqueta, descripcion }) {
  const W = Math.max(caja.clientWidth, 280), H = 250, izq = 58, der = 12, arriba = 12, abajo = 26;
  const total = Math.max(...series.map(s => s.desde + s.valores.length));
  const maximo = Math.max(...series.flatMap(s => s.valores), ...(banda ? banda.alto : [])) || 1;
  const base = 10 ** Math.floor(Math.log10(maximo / 5)), paso = [1, 2, 2.5, 5, 10].map(m => m * base).find(p => p * 5 >= maximo), pasos = Math.ceil(maximo / paso);
  const x = i => izq + i * (W - izq - der) / (total - 1), y = v => H - abajo - v / (paso * pasos) * (H - arriba - abajo);
  const puntos = (valores, desde) => valores.map((v, i) => `${x(desde + i).toFixed(1)},${y(v).toFixed(1)}`);
  let s = "";
  for (let i = 0; i <= pasos; i++) s += `<line x1="${izq}" x2="${W - der}" y1="${y(paso * i)}" y2="${y(paso * i)}" class="rejilla"/><text x="${izq - 8}" y="${y(paso * i) + 4}" text-anchor="end">${corto(paso * i)}</text>`;
  let ultimo = -99;
  for (const [i, t] of marcas) if (x(i) - ultimo > 62 && x(i) < W - 24) { s += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${t}</text>`; ultimo = x(i); }
  if (banda) s += `<polygon class="banda" points="${[...puntos(banda.alto, banda.desde), ...puntos(banda.bajo, banda.desde).reverse()].join(" ")}"/>`;
  for (const l of series) s += `<polyline points="${puntos(l.valores, l.desde).join(" ")}" style="stroke:var(${l.color})"/>`;
  s += `<g class="guia" visibility="hidden"><line y1="${arriba}" y2="${H - abajo}"/><circle r="4.5"/></g>`;
  caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${descripcion}">${s}</svg><p class="lectura" role="status">Pasa el cursor o toca la gráfica para ver cada valor.</p>`;
  const svg = caja.firstChild, guia = svg.querySelector(".guia"), lectura = caja.lastChild;
  svg.addEventListener("pointermove", e => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(total - 1, Math.round(((e.clientX - r.left) * W / r.width - izq) / (W - izq - der) * (total - 1))));
    const l = series.find(q => i >= q.desde && i < q.desde + q.valores.length);
    if (!l) return;
    const v = l.valores[i - l.desde];
    guia.setAttribute("visibility", "visible");
    guia.firstChild.setAttribute("x1", x(i)); guia.firstChild.setAttribute("x2", x(i));
    guia.lastChild.setAttribute("cx", x(i)); guia.lastChild.setAttribute("cy", y(v));
    lectura.textContent = `${etiqueta(i)}: ${numero(v)} personas (${l.nombre.toLowerCase()})`;
  });
  svg.addEventListener("pointerleave", () => guia.setAttribute("visibility", "hidden"));
}

function graficaBarras(filas, alElegir) {
  const maximo = Math.max(...filas.map(f => f.valor)) || 1;
  return nuevo("ul", { class: "barras" }, filas.map(f => {
    const contenido = [nuevo("span", {}, f.nombre), nuevo("i", {}, nuevo("b", { style: `width:${f.valor / maximo * 100}%` })), nuevo("span", { class: "valor" }, numero(f.valor))];
    return nuevo("li", {}, alElegir ? nuevo("button", { type: "button", onclick: () => alElegir(f.nombre) }, ...contenido) : nuevo("div", {}, ...contenido));
  }));
}

function montarMetro(caja, { completo = false } = {}) {
  let linea = "red", estacion = "";
  const ultimoDia = sumarDias(METRO.inicio, METRO.horizonte - 1);
  const hoy = new Date().toLocaleDateString("en-CA");
  const estacionesDe = l => Object.keys(METRO.series).filter(k => k.startsWith(l + "|")).map(k => k.slice(l.length + 1));

  const botones = nuevo("div", { class: "lineas", role: "group", "aria-label": "Línea" });
  const selector = nuevo("select", { id: "metro-estacion", onchange: () => { estacion = selector.value; pintar(); } });
  const fecha = nuevo("input", { type: "date", id: "metro-fecha", min: METRO.inicio, max: ultimoDia, value: hoy >= METRO.inicio && hoy <= ultimoDia ? hoy : METRO.inicio, onchange: () => pintarDia() });
  const dia = nuevo("div", { class: "dia", role: "status" }), cifras = nuevo("div", { class: "datos" }), principal = nuevo("div", { class: "grafica" }), extra = nuevo("div");
  const titulo = nuevo("h3");

  const serie = () => METRO.series[estacion ? `${linea}|${estacion}` : linea];
  const elegirLinea = l => { linea = l; estacion = ""; pintar(); };

  function pintarDia() {
    const s = serie(), i = Math.round((Date.parse(fecha.value) - Date.parse(METRO.inicio)) / 864e5);
    if (!(i >= 0 && i < METRO.horizonte)) { dia.replaceChildren(nuevo("span", {}, `Elige una fecha entre el ${texto(METRO.inicio, { day: "numeric", month: "long" })} y el ${texto(ultimoDia, { day: "numeric", month: "long", year: "numeric" })}.`)); return; }
    const v = s.pronostico[i];
    dia.replaceChildren(nuevo("strong", {}, numero(v)), nuevo("span", {}, `personas esperadas el ${texto(fecha.value, LARGA)}`),
      nuevo("small", {}, `Normalmente entre ${numero(v * s.margen[0])} y ${numero(v * s.margen[1])}`));
  }

  function pintar() {
    const s = serie(), promedio = l => l.reduce((a, b) => a + b, 0) / l.length;
    botones.replaceChildren(...["red", ...METRO.lineas].map(l => nuevo("button", { type: "button", "aria-pressed": l === linea, onclick: () => elegirLinea(l) },
      ...(l === "red" ? ["Toda la red"] : [nuevo("i", { style: `background:${COLORES_LINEA[l]}` }), `Línea ${l}`]))));
    selector.replaceChildren(...(linea === "red" ? [nuevo("option", { value: "" }, "Elige primero una línea")] : [nuevo("option", { value: "" }, "Todas las estaciones"), ...estacionesDe(linea).map(e => nuevo("option", { value: e }, e))]));
    selector.disabled = linea === "red"; selector.value = estacion;
    titulo.textContent = estacion ? `${estacion}, línea ${linea}` : linea === "red" ? "Toda la red" : `Línea ${linea}`;

    const mejor = s.semana.indexOf(Math.max(...s.semana)), cifra = (n, v, d) => nuevo("div", {}, nuevo("span", {}, n), nuevo("strong", {}, v), nuevo("small", {}, d));
    const ultimoMes = texto(METRO.corte, { month: "long", year: "numeric" });
    cifras.replaceChildren(cifra("Afluencia diaria", numero(s.meses.at(-1)), `promedio de ${ultimoMes}`), cifra("Pronóstico", numero(promedio(s.pronostico)), `promedio diario, próximos ${METRO.horizonte} días`), cifra("Día con más gente", DIAS[mejor], `${numero(s.semana[mejor])} en promedio`));

    const n = s.dias.length, primero = sumarDias(METRO.corte, 1 - n), marcas = [];
    for (let i = 0; i < n + METRO.horizonte; i++) { const f = sumarDias(primero, i); if (f.endsWith("-01")) marcas.push([i, texto(f, { day: "numeric", month: "short" })]); }
    graficaLineas(principal, {
      descripcion: `Afluencia diaria reciente y pronóstico de ${titulo.textContent}`, marcas, etiqueta: i => texto(sumarDias(primero, i), LARGA),
      series: [{ nombre: "Real", color: "--s1", desde: 0, valores: s.dias }, { nombre: "Pronóstico", color: "--s2", desde: n, valores: s.pronostico }],
      banda: { desde: n, bajo: s.pronostico.map(v => v * s.margen[0]), alto: s.pronostico.map(v => v * s.margen[1]) },
    });
    pintarDia();
    if (completo) pintarExtra(s);
  }

  function pintarExtra(s) {
    const historia = nuevo("div", { class: "grafica" }), [a, m] = METRO.primerMes.split("-").map(Number);
    const mes = i => new Date(Date.UTC(a, m - 1 + i, 1)).toISOString().slice(0, 10);
    const lista = linea === "red" ? METRO.lineas.map(l => ({ nombre: `Línea ${l}`, valor: METRO.series[l].meses.at(-1) })) : estacionesDe(linea).map(e => ({ nombre: e, valor: METRO.series[`${linea}|${e}`].meses.at(-1) }));
    lista.sort((p, q) => q.valor - p.valor);
    const filas = s.pronostico.map((v, i) => nuevo("tr", {}, nuevo("td", {}, texto(sumarDias(METRO.inicio, i), LARGA)), nuevo("td", {}, numero(v)), nuevo("td", {}, `${numero(v * s.margen[0])} a ${numero(v * s.margen[1])}`)));
    extra.replaceChildren(
      nuevo("h4", {}, "Afluencia diaria promedio por mes"), estacion && s.cerrada ? nuevo("p", { class: "aviso" }, `Registró ${s.cerrada} días en cero durante el último año, por cierres o falta de servicio.`) : "", historia,
      nuevo("div", { class: "dos" }, nuevo("section", {}, nuevo("h4", {}, "Promedio por día de la semana"), graficaBarras(DIAS.map((d, i) => ({ nombre: d, valor: s.semana[i] })))),
        nuevo("section", {}, nuevo("h4", {}, linea === "red" ? "Líneas con más gente" : "Estaciones con más gente"), graficaBarras(lista.slice(0, 12), nombre => linea === "red" ? elegirLinea(nombre.replace("Línea ", "")) : (estacion = nombre, pintar())))),
      nuevo("details", {}, nuevo("summary", {}, "Ver el pronóstico en tabla"), nuevo("div", { class: "tabla-metro", tabindex: 0 }, nuevo("table", {}, nuevo("thead", {}, nuevo("tr", {}, ["Fecha", "Pronóstico", "Rango normal"].map(t => nuevo("th", {}, t)))), nuevo("tbody", {}, filas)))));
    graficaLineas(historia, { descripcion: "Afluencia diaria promedio por mes", series: [{ nombre: "Promedio diario", color: "--s1", desde: 0, valores: s.meses }],
      marcas: s.meses.map((_, i) => [i, mes(i).slice(0, 4)]).filter(([i]) => mes(i).slice(5, 7) === "01"), etiqueta: i => texto(mes(i), { month: "long", year: "numeric" }) });
  }

  caja.classList.add("metro");
  caja.replaceChildren(botones,
    nuevo("div", { class: "filtros" }, nuevo("label", { for: "metro-estacion" }, "Estación"), selector, nuevo("label", { for: "metro-fecha" }, "Fecha"), fecha),
    titulo, nuevo("div", { class: "resumen" }, dia, cifras),
    nuevo("p", { class: "clave" }, ...[["--s1", "Real", ""], ["--s2", "Pronóstico", ""], ["--s2", "Rango en 8 de cada 10 días de prueba", "rango"]].map(([c, t, clase]) => nuevo("span", {}, nuevo("i", { class: clase, style: `background:var(${c})` }), t))),
    principal, extra);
  pintar();
  let ancho = caja.clientWidth;
  addEventListener("resize", () => { if (caja.clientWidth !== ancho) { ancho = caja.clientWidth; pintar(); } });
}
