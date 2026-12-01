const pistaArtesanias = document.getElementById("pistaArtesanias");
const estadoCarrusel = document.getElementById("estadoCarrusel");
const botonPausa = document.getElementById("pausarCarrusel");
if (botonPausa && pistaArtesanias) {
    botonPausa.addEventListener("click", () => {
        const panel = pistaArtesanias.closest(".carrusel-artesanal");
        const pausado = panel.classList.toggle("carrusel-pausado");
        botonPausa.textContent = pausado ? "Reanudar carrusel" : "Pausar carrusel";
        botonPausa.setAttribute("aria-pressed", String(pausado));
    });
}

function esProductoVisible(producto) {
    return producto.estado === "activo" && producto.reservadoParaEmprendimiento === false;
}

function esArtesania(producto) {
    return producto.categoriaId === "CAT01";
}

function crearTarjetaCarrusel(producto, oculta = false) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "item-carrusel";

    if (oculta) {
        tarjeta.setAttribute("aria-hidden", "true");
    }

    const media = document.createElement("div");
    media.className = "media-carrusel";

    const imagen = document.createElement("img");
    imagen.src = producto.imagen;
    imagen.alt = producto.nombre;
    imagen.loading = "lazy";
    imagen.decoding = "async";
    imagen.referrerPolicy = "no-referrer";

    imagen.addEventListener("error", () => {
        media.textContent = "Imagen no disponible";
        media.style.display = "grid";
        media.style.placeItems = "center";
        media.style.padding = "16px";
        media.style.textAlign = "center";
    }, { once: true });

    media.appendChild(imagen);

    const titulo = document.createElement("h3");
    titulo.className = "titulo-carrusel";
    titulo.textContent = producto.nombre;

    tarjeta.append(media, titulo);

    return tarjeta;
}

async function cargarCarruselArtesanias() {
    if (!pistaArtesanias || !estadoCarrusel) {
        return;
    }

    try {
        const respuesta = await fetch("datos/productos.json");
        if (!respuesta.ok) {
            throw new Error("No se pudo leer productos.json");
        }

        const datos = await respuesta.json();

        if (!Array.isArray(datos.productos)) {
            throw new Error("El formato del JSON no es válido.");
        }

        const artesanias = datos.productos
            .filter(esProductoVisible)
            .filter(esArtesania)
            .slice(0, 10);

        if (artesanias.length === 0) {
            estadoCarrusel.textContent = "No hay artesanías disponibles para mostrar.";
            return;
        }

        pistaArtesanias.replaceChildren();

        artesanias.forEach(producto => {
            pistaArtesanias.appendChild(crearTarjetaCarrusel(producto, false));
        });

        artesanias.forEach(producto => {
            pistaArtesanias.appendChild(crearTarjetaCarrusel(producto, true));
        });

        estadoCarrusel.hidden = true;
        if (botonPausa) {
            botonPausa.hidden = false;
        }
    } catch (error) {
        console.error("Error al cargar el carrusel:", error);
        estadoCarrusel.textContent = "No se pudieron cargar las artesanías destacadas.";
    }
}

document.addEventListener("DOMContentLoaded", cargarCarruselArtesanias);