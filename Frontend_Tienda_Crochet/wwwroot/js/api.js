// Dirección de la API para el entorno de desarrollo actual.
const API_BASE_URL = "https://localhost:7069/api";

// Centraliza las consultas GET. Las escrituras se integrarán en otra etapa.
async function consultarApi(ruta) {
    const respuesta = await fetch(API_BASE_URL + ruta, {
        method: "GET",
        credentials: "include",
        headers: {
            "Accept": "application/json"
        },
        cache: "no-store"
    });

    // Un cuerpo vacío no se intenta convertir a JSON.
    const texto = await respuesta.text();
    let datos = null;
    if (texto.trim()) {
        try {
            datos = JSON.parse(texto);
        } catch {
            if (respuesta.ok) {
                throw new Error("La API devolvió una respuesta con formato incorrecto.");
            }
        }
    }

    if (!respuesta.ok) {
        const error = new Error(datos && datos.title
            ? datos.title
            : "Error HTTP " + respuesta.status);
        error.status = respuesta.status;
        error.ruta = ruta;
        error.errors = datos && datos.errors ? datos.errors : null;
        throw error;
    }

    return datos;
}
