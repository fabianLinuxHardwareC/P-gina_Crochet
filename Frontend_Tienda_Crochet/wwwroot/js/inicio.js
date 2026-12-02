// Carrusel de artesanías: velocidad gradual, sin reiniciar la animación al pasar el mouse.
const pistaArtesanias = document.getElementById("pistaArtesanias");
const estadoCarrusel = document.getElementById("estadoCarrusel");
const ventanaCarrusel = pistaArtesanias.closest(".carrusel-ventana");
const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");
const entradaTactil = window.matchMedia("(pointer: coarse)");
const VELOCIDAD_NORMAL = 25;
const VELOCIDAD_RAPIDA = 64;
let velocidad = VELOCIDAD_NORMAL;
let cursorEncima = false;
let detenido = false;
let focoTeclado = false;
let ultimoTiempo = 0;
let desplazamiento = 0;
let animacion = 0;
let carruselVisible = true;

function crearTarjetaCarrusel(producto, copia = false) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "item-carrusel";
    const enlace = document.createElement("a");
    enlace.href = "detalle-producto.html?id=" + encodeURIComponent(producto.id);
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.setAttribute("aria-label", producto.nombre + " (abre otra pestaña)");
    if (copia) {
        tarjeta.setAttribute("aria-hidden", "true");
        enlace.tabIndex = -1;
    }
    const media = document.createElement("div");
    media.className = "media-carrusel";
    media.textContent = "Imagen no disponible";
    if (typeof producto.imagen === "string" && producto.imagen.startsWith("https://")) {
        const imagen = document.createElement("img");
        imagen.alt = "";
        imagen.loading = "lazy";
        imagen.decoding = "async";
        imagen.referrerPolicy = "no-referrer";
        imagen.addEventListener("error", () => { media.textContent = "Imagen no disponible"; }, { once: true });
        media.replaceChildren(imagen);
        imagen.src = producto.imagen;
    }
    const titulo = document.createElement("h3");
    titulo.className = "titulo-carrusel";
    titulo.textContent = producto.nombre;
    enlace.append(media, titulo);
    tarjeta.append(enlace);
    return tarjeta;
}

function animarCarrusel(tiempo) {
    const delta = ultimoTiempo ? Math.min((tiempo - ultimoTiempo) / 1000, .05) : 0;
    ultimoTiempo = tiempo;
    const automatico = !movimientoReducido.matches && !entradaTactil.matches && !detenido && !focoTeclado && carruselVisible && !document.hidden;
    const primeraCopia = pistaArtesanias.querySelector('[aria-hidden="true"]');
    if (automatico && primeraCopia) {
        // La distancia exacta hasta la primera copia incluye el espacio entre tarjetas.
        const ciclo = primeraCopia.offsetLeft - pistaArtesanias.firstElementChild.offsetLeft;
        if (ciclo > 0 && ventanaCarrusel.clientWidth < ciclo) {
            const objetivo = cursorEncima ? VELOCIDAD_RAPIDA : VELOCIDAD_NORMAL;
            velocidad += (objetivo - velocidad) * Math.min(1, delta * 4);
            // Conserva la fracción de pixel para evitar saltos a velocidad lenta.
            if (Math.abs(ventanaCarrusel.scrollLeft - desplazamiento) > 1) desplazamiento = ventanaCarrusel.scrollLeft;
            desplazamiento = (desplazamiento + velocidad * delta) % ciclo;
            ventanaCarrusel.scrollLeft = desplazamiento;
        }
    } else {
        desplazamiento = ventanaCarrusel.scrollLeft;
    }
    animacion = requestAnimationFrame(animarCarrusel);
}
ventanaCarrusel.addEventListener("mouseenter", () => { cursorEncima = true; });
ventanaCarrusel.addEventListener("mouseleave", () => { cursorEncima = false; });
ventanaCarrusel.addEventListener("focusin", evento => { focoTeclado = evento.target.matches(":focus-visible"); });
ventanaCarrusel.addEventListener("focusout", evento => { if (!ventanaCarrusel.contains(evento.relatedTarget)) focoTeclado = false; });
ventanaCarrusel.addEventListener("keydown", evento => {
    if (evento.code === "Space" && evento.target === ventanaCarrusel) {
        evento.preventDefault();
        detenido = !detenido;
        focoTeclado = false;
    }
    if (["ArrowLeft", "ArrowRight"].includes(evento.key)) {
        evento.preventDefault();
        detenido = true;
        ventanaCarrusel.scrollBy({ left: evento.key === "ArrowRight" ? 238 : -238, behavior: movimientoReducido.matches ? "auto" : "smooth" });
    }
});
if ("IntersectionObserver" in window) {
    new IntersectionObserver(entradas => { carruselVisible = entradas[0].isIntersecting; }).observe(ventanaCarrusel);
}

async function cargarCarruselArtesanias() {
    try {
        const respuesta = await fetch("datos/productos.json");
        if (!respuesta.ok) throw new Error("Error HTTP " + respuesta.status);
        const datos = await respuesta.json();
        if (!Array.isArray(datos.productos)) throw new Error("Formato de datos incorrecto");
        const artesanias = datos.productos.filter(producto => producto.estado === "activo" && producto.reservadoParaEmprendimiento === false && producto.categoriaId === "CAT01").slice(0, 10);
        if (!artesanias.length) { estadoCarrusel.textContent = "No hay artesanías disponibles."; return; }
        pistaArtesanias.replaceChildren();
        artesanias.forEach(producto => pistaArtesanias.append(crearTarjetaCarrusel(producto)));
        artesanias.forEach(producto => pistaArtesanias.append(crearTarjetaCarrusel(producto, true)));
        estadoCarrusel.hidden = true;
        cancelAnimationFrame(animacion);
        animacion = requestAnimationFrame(animarCarrusel);
    } catch (error) {
        console.error("Error al cargar las artesanías:", error);
        estadoCarrusel.textContent = "No se pudieron cargar las artesanías destacadas.";
    }
}
cargarCarruselArtesanias();
