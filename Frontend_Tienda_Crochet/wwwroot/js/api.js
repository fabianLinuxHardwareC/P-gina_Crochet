// Dirección de la API para el entorno de desarrollo actual.
const API_BASE_URL = "https://localhost:7069/api";

// Conserva las consultas GET de la etapa del catálogo.
async function consultarApi(ruta) {
    return solicitarApi(ruta, "GET");
}

// Obtener un token nuevo antes de cada escritura. No se guarda en el navegador.
async function enviarApi(ruta, metodo, datos) {
    const csrf = await consultarApi("/usuarios/csrf");
    if (!csrf || typeof csrf.token !== "string" || !csrf.token.trim()) {
        throw new Error("No se pudo obtener el token de seguridad.");
    }
    return solicitarApi(ruta, metodo, datos, csrf.token);
}

// Centraliza las peticiones, las cookies y los errores HTTP.
async function solicitarApi(ruta, metodo, datos, token) {
    const opciones = {
        method: metodo,
        credentials: "include",
        headers: { "Accept": "application/json" },
        cache: "no-store"
    };
    if (datos !== undefined) {
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = JSON.stringify(datos);
    }
    if (token) {
        opciones.headers["X-CSRF-TOKEN"] = token;
    }
    const respuesta = await fetch(API_BASE_URL + ruta, opciones);

    // Un cuerpo vacío (por ejemplo, 204) no se convierte a JSON.
    const texto = await respuesta.text();
    let resultado = null;
    if (texto.trim()) {
        try {
            resultado = JSON.parse(texto);
        } catch {
            if (respuesta.ok) {
                throw new Error("La API devolvió una respuesta con formato incorrecto.");
            }
        }
    }
    if (!respuesta.ok) {
        const error = new Error(resultado && resultado.title
            ? resultado.title
            : "Error HTTP " + respuesta.status);
        error.status = respuesta.status;
        error.ruta = ruta;
        error.errors = resultado && resultado.errors ? resultado.errors : null;
        throw error;
    }
    return resultado;
}

// La API es la fuente de verdad de la sesión y del rol.
async function consultarUsuarioActual() {
    try {
        const usuario = await consultarApi("/usuarios/me");
        if (!usuario || !["Cliente", "Administrador"].includes(usuario.rol)) {
            throw new Error("No se pudo verificar el rol del usuario.");
        }
        return usuario;
    } catch (error) {
        if (error.status === 401) {
            return null;
        }
        throw error;
    }
}
