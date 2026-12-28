// API simulada. Imita las respuestas de un servidor, con datos inventados.

const bd = {
  comunicados: [
    { fecha: "2026-12-21", titulo: "Horario de fin de año", area: "Recursos Humanos" },
    { fecha: "2026-12-17", titulo: "Mantenimiento de la red el sábado", area: "TI" },
    { fecha: "2026-12-10", titulo: "Nuevo formato de solicitud de compra", area: "Administración" },
  ],
  proyectos: [
    { id: 1, nombre: "Tablero comercial", area: "Comercial", avance: 80, estado: "En curso" },
    { id: 2, nombre: "Inventario con código QR", area: "TI", avance: 35, estado: "En curso" },
    { id: 3, nombre: "Firma digital de formatos", area: "Administración", avance: 0, estado: "Por iniciar" },
    { id: 4, nombre: "Renovación de red Wi-Fi", area: "TI", avance: 100, estado: "Terminado" },
    { id: 5, nombre: "Catálogo de indicadores", area: "Dirección", avance: 0, estado: "Por iniciar" },
  ],
  inventario: [
    { clave: "LAP-001", tipo: "Laptop", asignado: "Persona A", area: "Comercial", estado: "Asignado", mantenimiento: "2027-01-12" },
    { clave: "LAP-002", tipo: "Laptop", asignado: "Persona B", area: "Administración", estado: "Asignado", mantenimiento: "2027-02-03" },
    { clave: "LAP-003", tipo: "Laptop", asignado: "Sin asignar", area: "TI", estado: "Disponible", mantenimiento: "2027-03-15" },
    { clave: "IMP-001", tipo: "Impresora", asignado: "Recepción", area: "Administración", estado: "Asignado", mantenimiento: "2027-01-20" },
    { clave: "SRV-001", tipo: "Servidor", asignado: "Centro de datos", area: "TI", estado: "Asignado", mantenimiento: "2027-01-08" },
    { clave: "MON-004", tipo: "Monitor", asignado: "Sin asignar", area: "TI", estado: "En reparación", mantenimiento: "2027-01-05" },
  ],
  solicitudes: [
    { id: 104, titulo: "No imprime la impresora de recepción", prioridad: "Media", estado: "Abierta" },
    { id: 103, titulo: "Solicitud de acceso a carpeta", prioridad: "Baja", estado: "En atención" },
    { id: 102, titulo: "Lentitud en el reporte mensual", prioridad: "Alta", estado: "En atención" },
    { id: 101, titulo: "Cambio de teclado", prioridad: "Baja", estado: "Resuelta" },
  ],
};

const PERMISOS = {
  TI: ["inicio", "reportes", "proyectos", "solicitudes", "inventario", "permisos"],
  Dirección: ["inicio", "reportes", "proyectos"],
  Comercial: ["inicio", "reportes", "solicitudes"],
  Administración: ["inicio", "solicitudes", "inventario"],
};

const buscar = (lista, texto) => lista.filter(x => Object.values(x).join(" ").toLowerCase().includes((texto || "").toLowerCase()));

const RUTAS = {
  "GET /api/comunicados": () => bd.comunicados,
  "GET /api/resumen": () => ({
    ventas: VENTAS_MES.at(-1).importe,
    solicitudes: bd.solicitudes.filter(i => i.estado !== "Resuelta").length,
    proyectos: bd.proyectos.filter(p => p.estado === "En curso").length,
    mantenimientos: bd.inventario.filter(a => a.mantenimiento < "2027-02-01").length,
  }),
  "GET /api/reportes/mensual": ({ anio }) => VENTAS_MES.filter(v => !anio || v.mes.startsWith(anio)),
  "GET /api/reportes/productos": ({ anio }) => VENTAS_PRODUCTO.filter(v => v.anio === anio),
  "GET /api/proyectos": () => bd.proyectos,
  "PATCH /api/proyectos": ({ id, estado }) => {
    const p = bd.proyectos.find(x => x.id === id);
    p.estado = estado;
    p.avance = estado === "Terminado" ? 100 : Math.max(p.avance, 10);
    return p;
  },
  "GET /api/inventario": ({ texto }) => buscar(bd.inventario, texto),
  "GET /api/solicitudes": () => bd.solicitudes,
  "POST /api/solicitudes": ({ titulo, prioridad }) => {
    const nueva = { id: bd.solicitudes[0].id + 1, titulo, prioridad, estado: "Abierta" };
    bd.solicitudes.unshift(nueva);
    return nueva;
  },
  "PATCH /api/solicitudes": ({ id, estado }) => Object.assign(bd.solicitudes.find(x => x.id === id), { estado }),
  "GET /api/permisos": () => PERMISOS,
};

// Cada petición queda registrada para mostrarla en la demo
const registro = [];
let alPedir = () => {};  // la demo la cambia para actualizar la lista

async function pedir(ruta, datos = {}) {
  await new Promise(listo => setTimeout(listo, 60));
  const respuesta = RUTAS[ruta](datos);
  registro.unshift({ hora: new Date().toLocaleTimeString("es-MX"), ruta, codigo: ruta.startsWith("POST") ? 201 : 200 });
  registro.length = Math.min(registro.length, 12);
  alPedir();
  return structuredClone(respuesta);
}
