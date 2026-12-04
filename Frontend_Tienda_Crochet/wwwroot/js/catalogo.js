// Catálogo: obtiene los productos y categorías desde la API.
const contenedor = document.getElementById("productos");
const mensaje = document.getElementById("mensaje");
const cantidadProductos = document.getElementById("cantidadProductos");
const botones = document.querySelectorAll(".filtros-categorias button[data-categoria]");

let productos = [];
let categorias = [];
const categoriaUrl = new URLSearchParams(window.location.search).get("categoria");
let categoriaSeleccionada = Array.from(botones).some(boton => boton.dataset.categoria === categoriaUrl) ? categoriaUrl : "todas";

function crearElemento(etiqueta, texto, clase) {
    const elemento = document.createElement(etiqueta);
    elemento.textContent = texto;
    if (clase) {
        elemento.className = clase;
    }
    return elemento;
}

function mostrarMensaje(texto, accion = null) {
    mensaje.textContent = texto;
    mensaje.hidden = !texto;
    if (accion) {
        mensaje.append(" ", accion);
    }
}

function crearTarjeta(producto) {
    const tarjeta = crearElemento("article", "", "tarjeta-producto tarjeta-navegable");
    const nombre = crearElemento("h3", producto.nombre);
    const imagenContenedor = crearElemento("div", "Imagen no disponible", "imagen-producto");

    // Las imágenes se obtienen de servidores externos HTTPS.
    if (typeof producto.imagen === "string" && producto.imagen.startsWith("https://")) {
        const imagen = document.createElement("img");
        imagen.alt = "Fotografía ilustrativa de " + producto.nombre;
        imagen.decoding = "async";
        imagen.referrerPolicy = "no-referrer";
        imagen.loading = "lazy";
        imagen.addEventListener("error", function () {
            imagenContenedor.textContent = "Imagen no disponible";
        }, { once: true });
        imagenContenedor.replaceChildren(imagen);
        imagen.src = producto.imagen;
    }

    const precio = crearElemento("p", "B/. " + producto.precio.toFixed(2), "precio");
    const categoria = categorias.find(item => item.id === producto.categoriaId);
    const nombreCategoria = crearElemento("p", categoria ? categoria.nombre : "Sin categoría");
    const disponibilidad = crearElemento("p", producto.stock > 0
        ? producto.stock + " unidades disponibles"
        : "Agotado", "disponibilidad");

    const enlace = crearElemento("a", "Ver detalle");
    enlace.href = "detalle-producto.html?id=" + encodeURIComponent(producto.id);
    enlace.className = "enlace-producto";
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.setAttribute("aria-label", "Ver detalle de " + producto.nombre + " (abre otra pestaña)");
    tarjeta.append(nombre, imagenContenedor, precio, nombreCategoria, disponibilidad, enlace);
    return tarjeta;
}

function mostrarProductos() {
    // Conserva los enlaces CAT01...CAT04 y los compara con los IDs numéricos de SQL.
    const idCategoria = categoriaSeleccionada === "todas"
        ? null
        : Number(categoriaSeleccionada.slice(3));
    const filtrados = productos.filter(producto =>
        categoriaSeleccionada === "todas" || producto.categoriaId === idCategoria
    );

    contenedor.replaceChildren();
    cantidadProductos.textContent = filtrados.length + " productos";
    botones.forEach(boton => {
        boton.setAttribute("aria-pressed", String(boton.dataset.categoria === categoriaSeleccionada));
    });

    if (filtrados.length === 0) {
        if (productos.length === 0) {
            const volver = crearElemento("a", "Volver al inicio", "boton");
            volver.href = "index.html";
            mostrarMensaje("No hay productos disponibles.", volver);
        } else {
            mostrarMensaje("No hay productos disponibles en esta categoría.");
        }
        return;
    }

    filtrados.forEach(producto => contenedor.append(crearTarjeta(producto)));
    mostrarMensaje("");
}

async function cargarCatalogo() {
    contenedor.replaceChildren();
    contenedor.setAttribute("aria-busy", "true");
    cantidadProductos.textContent = "";
    botones.forEach(boton => boton.disabled = true);
    mostrarMensaje("Cargando productos…");

    try {
        const [datosProductos, datosCategorias] = await Promise.all([
            consultarApi("/productos"),
            consultarApi("/categorias")
        ]);
        if (!Array.isArray(datosProductos) || !Array.isArray(datosCategorias)) {
            throw new Error("Formato de datos incorrecto.");
        }

        productos = datosProductos;
        categorias = datosCategorias;

        mostrarProductos();
        botones.forEach(boton => boton.disabled = false);
    } catch (error) {
        console.error("Error al cargar el catálogo:", error);
        contenedor.replaceChildren();
        const reintentar = crearElemento("button", "Reintentar");
        reintentar.type = "button";
        reintentar.addEventListener("click", cargarCatalogo);
        mostrarMensaje("No se pudo cargar el catálogo. Inténtalo nuevamente.", reintentar);
    } finally {
        contenedor.setAttribute("aria-busy", "false");
    }
}

botones.forEach(boton => {
    boton.addEventListener("click", function () {
        categoriaSeleccionada = boton.dataset.categoria;
        mostrarProductos();
    });
});

cargarCatalogo();
