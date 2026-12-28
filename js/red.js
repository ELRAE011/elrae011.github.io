// Diagrama de red de ejemplo: al fallar un equipo, su respaldo toma el lugar
const red = { enlace: false, nodo: false };

function pintarRed() {
  const nodo = (nombre, estado) => crear("div.nodo", {}, crear("strong", {}, nombre), etiqueta(estado));
  const par = (a, b, falla) => [nodo(a, falla ? "En falla" : "Activo"), nodo(b, falla ? "Activo" : "Respaldo")];
  const nivel = (titulo, nodos) => crear("section.nivel", {}, crear("h4", {}, titulo), crear("div.nodos", {}, nodos));
  const alternar = clave => crear("button", { type: "button", onclick: () => { red[clave] = !red[clave]; pintarRed(); } }, red[clave] ? `Restaurar ${clave}` : `Simular falla del ${clave}`);
  document.getElementById("red").replaceChildren(
    crear("div.controles", {}, alternar("enlace"), alternar("nodo")),
    crear("p.nota", { role: "status" }, red.enlace || red.nodo ? "El respaldo está activo. Los servicios siguen funcionando." : "Todo opera con el equipo principal."),
    nivel("Internet y VPN", par("Enlace principal", "Enlace secundario", red.enlace)),
    nivel("Firewall", [nodo("Reglas y acceso remoto", "Activo")]),
    nivel("Nodos de red", par("Nodo 1", "Nodo 2", red.nodo)),
    nivel("Redes separadas", ["Servidores", "Usuarios", "Wi-Fi", "Invitados"].map(n => nodo(n, "Activo"))));
}
pintarRed();
