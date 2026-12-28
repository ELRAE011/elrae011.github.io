// Marco de la demo: menú, rol, módulo abierto y peticiones
const $ = id => document.getElementById(id);
let rol = "TI", abierto = "inicio";

function pintarMenu() {
  const visibles = MODULOS.filter(m => PERMISOS[rol].includes(m.id));
  if (!visibles.some(m => m.id === abierto)) abierto = "inicio";
  $("menu").replaceChildren(...visibles.map(m => crear("button", { type: "button", "aria-pressed": m.id === abierto, onclick: () => abrir(m.id) }, m.nombre)),
    crear("span", {}, "Se amplía con módulos a la medida de cada área"));
  // En celular el menú es horizontal: lo mueve hasta el módulo abierto
  const activo = $("menu").querySelector("[aria-pressed=true]");
  $("menu").scrollLeft = activo.offsetLeft - $("menu").offsetLeft - 16;
}
function pintarRegistro() {
  $("registro").replaceChildren(...registro.slice(0, 5).map(p => crear("li", {}, crear("code", {}, p.ruta), crear("span", {}, `${p.codigo} · ${p.hora}`))));
}
async function abrir(id) {
  abierto = id;
  pintarMenu();
  const m = MODULOS.find(x => x.id === id);
  $("m-nombre").textContent = m.nombre;
  $("m-resumen").textContent = m.resumen;
  $("m-funciones").replaceChildren(...m.funciones.map(f => crear("li", {}, f)));
  $("m-apis").replaceChildren(...m.apis.map(a => crear("li", {}, crear("code", {}, a))));
  // Contenedor nuevo: una respuesta tardía de otro módulo no pisa al actual
  const caja = crear("div");
  $("contenido").replaceChildren(caja);
  await m.pintar(caja);
}
alPedir = pintarRegistro;
$("rol").append(...Object.keys(PERMISOS).map(r => crear("option", {}, r)));
$("rol").addEventListener("change", e => { rol = e.target.value; pintarMenu(); abrir(abierto); });
let anchoPrevio = innerWidth;
addEventListener("resize", () => { if (innerWidth !== anchoPrevio) { anchoPrevio = innerWidth; if (abierto === "reportes") abrir(abierto); } });
abrir("inicio");
