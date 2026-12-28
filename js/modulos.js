// Módulos de la intranet. Cada uno dice qué hace, qué API consume y cómo se dibuja.
function crear(tipo, atributos = {}, ...hijos) {
  const [etiqueta, ...clases] = tipo.split(".");
  const e = document.createElement(etiqueta);
  if (clases.length) e.className = clases.join(" ");
  for (const [k, v] of Object.entries(atributos))
    k.startsWith("on") ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...hijos.flat());
  return e;
}
const ESTADOS = {
  Abierta: "alerta", "En atención": "curso", Resuelta: "bien", "Por iniciar": "neutro", "En curso": "curso",
  Terminado: "bien", Asignado: "bien", Disponible: "neutro", "En reparación": "alerta",
  Activo: "bien", Respaldo: "neutro", "En falla": "alerta",
};
const etiqueta = texto => crear(`span.etiqueta.${ESTADOS[texto] || "neutro"}`, {}, texto);
const cifra = (nombre, valor, nota) => crear("div.cifra", {}, crear("span", {}, nombre), crear("strong", {}, valor), crear("small", {}, nota));
const bloque = (titulo, ...hijos) => crear("section.bloque", {}, crear("h4", {}, titulo), ...hijos);
const tabla = (titulos, filas) => crear("div.tabla", { tabindex: 0 }, crear("table", {},
  crear("thead", {}, crear("tr", {}, titulos.map(t => crear("th", {}, t)))),
  crear("tbody", {}, filas.map(f => crear("tr", {}, f.map(c => crear("td", {}, c)))))));
const leyenda = pares => crear("div.leyenda", {}, pares.map(([n, c]) => crear("span", {}, crear("i", { style: `background:${c}` }), n)));

function buscador(texto, alBuscar) {
  const campo = crear("input", { type: "search", placeholder: texto, "aria-label": texto });
  campo.addEventListener("input", () => alBuscar(campo.value));
  return campo;
}

const MODULOS = [
  {
    id: "inicio", nombre: "Inicio", resumen: "Avisos e indicadores en un solo lugar.",
    funciones: ["Avisos internos", "Indicadores generales", "Pendientes del día"],
    apis: ["GET /api/resumen", "GET /api/comunicados"],
    async pintar(caja) {
      const [r, avisos] = await Promise.all([pedir("GET /api/resumen"), pedir("GET /api/comunicados")]);
      caja.replaceChildren(
        crear("div.cifras", {}, cifra("Ventas del mes", pesos(r.ventas), "diciembre 2026"), cifra("Proyectos en curso", r.proyectos, "de 5 registrados"),
          cifra("Solicitudes activas", r.solicitudes, "sin resolver"), cifra("Mantenimientos", r.mantenimientos, "antes de febrero")),
        bloque("Comunicados", crear("ul.avisos", {}, avisos.map(a => crear("li", {}, crear("strong", {}, a.titulo), crear("span", {}, `${a.area} · ${a.fecha}`))))));
    },
  },
  {
    id: "reportes", nombre: "Reportes", resumen: "Gráficas interactivas por periodo y categoría.",
    funciones: ["Comparación entre años", "Filtros por periodo", "Gráficas propias en SVG"],
    apis: ["GET /api/reportes/mensual", "GET /api/reportes/productos"],
    async pintar(caja) {
      const selector = crear("select", { id: "anio-ventas" }, ["2026", "2025"].map(a => crear("option", {}, a)));
      const cuerpo = crear("div");
      const actualizar = async () => {
        const anio = selector.value, previo = String(anio - 1);
        const [actual, antes, productos] = await Promise.all([pedir("GET /api/reportes/mensual", { anio }), pedir("GET /api/reportes/mensual", { anio: previo }), pedir("GET /api/reportes/productos", { anio })]);
        const suma = l => l.reduce((t, v) => t + v.importe, 0), cambio = (suma(actual) / suma(antes) - 1) * 100;
        const g1 = crear("div"), g2 = crear("div");
        cuerpo.replaceChildren(
          crear("div.cifras", {}, cifra("Ventas", pesos(suma(actual)), `año ${anio}`), cifra("Crecimiento", `${cambio > 0 ? "+" : ""}${cambio.toFixed(1)} %`, `contra ${previo}`), cifra("Promedio mensual", pesos(suma(actual) / 12), "por mes")),
          bloque("Ventas por mes", leyenda([[anio, "var(--s1)"], [previo, "var(--s2)"]]), g1), bloque("Ventas por producto", g2));
        lineas(g1, [{ nombre: previo, color: "var(--s2)", puntos: antes.map(v => ({ ...v, mes: anio + v.mes.slice(4) })) }, { nombre: anio, color: "var(--s1)", puntos: actual }]);
        barras(g2, productos.map(p => ({ nombre: p.nombre, valor: p.importe })));
      };
      selector.addEventListener("change", actualizar);
      caja.replaceChildren(crear("div.controles", {}, crear("label", { for: "anio-ventas" }, "Año"), selector), cuerpo);
      await actualizar();
    },
  },
  {
    id: "proyectos", nombre: "Proyectos", resumen: "Avance de proyectos por estado.",
    funciones: ["Tablero por estado", "Porcentaje de avance", "Cambios al momento"],
    apis: ["GET /api/proyectos", "PATCH /api/proyectos"],
    async pintar(caja) {
      const lista = await pedir("GET /api/proyectos"), orden = ["Por iniciar", "En curso", "Terminado"];
      caja.replaceChildren(crear("div.columnas", {}, orden.map((estado, i) => crear("section", {}, crear("h4", {}, estado),
        lista.filter(p => p.estado === estado).map(p => crear("article.tarjeta", {}, crear("strong", {}, p.nombre), crear("span", {}, `${p.area} · ${p.avance} %`),
          crear("div.avance", {}, crear("i", { style: `width:${p.avance}%` })),
          orden[i + 1] ? crear("button", { type: "button", onclick: async () => { await pedir("PATCH /api/proyectos", { id: p.id, estado: orden[i + 1] }); this.pintar(caja); } }, `Pasar a ${orden[i + 1].toLowerCase()}`) : ""))))));
    },
  },
  {
    id: "solicitudes", nombre: "Solicitudes", resumen: "Registro y seguimiento de solicitudes de soporte.",
    funciones: ["Alta de solicitudes", "Prioridad y estado", "Seguimiento hasta resolver"],
    apis: ["GET /api/solicitudes", "POST /api/solicitudes", "PATCH /api/solicitudes"],
    async pintar(caja) {
      const lista = await pedir("GET /api/solicitudes"), sigue = { Abierta: "En atención", "En atención": "Resuelta" };
      const titulo = crear("input", { type: "text", required: "", maxlength: 60, placeholder: "Describe el problema", "aria-label": "Describe el problema" });
      const prioridad = crear("select", { "aria-label": "Prioridad" }, ["Media", "Alta", "Baja"].map(p => crear("option", {}, p)));
      const forma = crear("form.controles", { onsubmit: async e => { e.preventDefault(); if (!titulo.value.trim()) return; await pedir("POST /api/solicitudes", { titulo: titulo.value.trim(), prioridad: prioridad.value }); this.pintar(caja); } }, titulo, prioridad, crear("button.principal", { type: "submit" }, "Registrar"));
      caja.replaceChildren(forma, tabla(["Folio", "Problema", "Prioridad", "Estado", "Acción"], lista.map(i => [`#${i.id}`, i.titulo, i.prioridad, etiqueta(i.estado),
        sigue[i.estado] ? crear("button", { type: "button", onclick: async () => { await pedir("PATCH /api/solicitudes", { id: i.id, estado: sigue[i.estado] }); this.pintar(caja); } }, sigue[i.estado] === "Resuelta" ? "Resolver" : "Atender") : ""])));
    },
  },
  {
    id: "inventario", nombre: "Inventario", resumen: "Consulta de equipos con búsqueda.",
    funciones: ["Búsqueda inmediata", "Asignación y estado", "Fechas de mantenimiento"],
    apis: ["GET /api/inventario"],
    async pintar(caja) {
      const cuerpo = crear("div");
      const actualizar = async texto => {
        const filas = await pedir("GET /api/inventario", { texto });
        cuerpo.replaceChildren(filas.length ? tabla(["Clave", "Tipo", "Asignado a", "Área", "Estado", "Mantenimiento"], filas.map(a => [a.clave, a.tipo, a.asignado, a.area, etiqueta(a.estado), a.mantenimiento])) : crear("p.nota", {}, "Ningún equipo coincide con la búsqueda."));
      };
      caja.replaceChildren(crear("div.controles", {}, buscador("Buscar equipo, área o estado", actualizar)), cuerpo);
      await actualizar("");
    },
  },
  {
    id: "permisos", nombre: "Permisos", resumen: "Qué puede ver cada rol.",
    funciones: ["Permisos por rol", "Menú adaptado a cada usuario", "Matriz de accesos"],
    apis: ["GET /api/permisos"],
    async pintar(caja) {
      const permisos = await pedir("GET /api/permisos"), roles = Object.keys(permisos);
      caja.replaceChildren(crear("p.nota", {}, "Cambia el rol en la parte superior de la demo para ver cómo se ajusta el menú."),
        tabla(["Módulo", ...roles], MODULOS.map(m => [m.nombre, ...roles.map(r => permisos[r].includes(m.id) ? "Sí" : "No")])));
    },
  },
];
