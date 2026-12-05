// Detalle y productos similares obtenidos desde la API.
const MAX_SIMILARES = 8;
const estadoDetalle = document.getElementById("estadoDetalle");
const mensajeDetalle = document.getElementById("mensajeDetalle");
const reintentarDetalle = document.getElementById("reintentarDetalle");
const detalleProducto = document.getElementById("detalleProducto");
const seccionSimilares = document.getElementById("seccionSimilares");
const listaSimilares = document.getElementById("listaSimilares");
const cantidad = document.getElementById("cantidad");
const agregarCarrito = document.getElementById("agregarCarrito");
const notaCarrito = document.getElementById("notaCarrito");
let productoActual = null;

// El ID llega desde el enlace «Ver detalle» del catálogo.
const idParametro = new URLSearchParams(window.location.search).get("id");
const idProducto = Number(idParametro);

function crearElemento(etiqueta, texto, clase) {
    const elemento = document.createElement(etiqueta);
    elemento.textContent = texto;
    if (clase) {
        elemento.className = clase;
    }
    return elemento;
}

function obtenerCategoria(producto, categorias) {
    const categoria = categorias.find(item => item.id === producto.categoriaId);
    return categoria ? categoria.nombre : "Sin categoría";
}

function obtenerDisponibilidad(producto) {
    if (producto.stock === 1) {
        return "1 unidad disponible";
    }
    return producto.stock > 0 ? producto.stock + " unidades disponibles" : "Agotado";
}

// La fotografía es externa: si no carga, mostramos un texto de respaldo.
function mostrarImagen(contenedor, producto, cargaDiferida = false) {
    contenedor.textContent = "Imagen no disponible";
    if (typeof producto.imagen !== "string" || !producto.imagen.startsWith("https://")) {
        return;
    }

    const imagen = document.createElement("img");
    imagen.alt = "Fotografía ilustrativa de " + producto.nombre;
    imagen.decoding = "async";
    imagen.referrerPolicy = "no-referrer";
    imagen.loading = cargaDiferida ? "lazy" : "eager";
    imagen.addEventListener("error", function () {
        contenedor.textContent = "Imagen no disponible";
    }, { once: true });
    contenedor.replaceChildren(imagen);
    imagen.src = producto.imagen;
}

function mostrarDetalle(producto, categorias) {
    document.title = producto.nombre + " | Crochet Paradise";
    document.getElementById("nombreProducto").textContent = producto.nombre;
    document.getElementById("categoriaProducto").textContent = obtenerCategoria(producto, categorias);
    document.getElementById("precioProducto").textContent = "B/. " + producto.precio.toFixed(2);
    document.getElementById("descripcionProducto").textContent = producto.descripcion;

    const stock = document.getElementById("stockProducto");
    stock.textContent = obtenerDisponibilidad(producto);
    stock.classList.toggle("agotado", producto.stock <= 0);
    mostrarImagen(document.getElementById("imagenProducto"), producto);

    productoActual = producto;
    const disponible = producto.stock > 0;
    cantidad.disabled = !disponible;
    cantidad.value = disponible ? "1" : "";
    if (disponible) {
        cantidad.max = String(producto.stock);
    } else {
        cantidad.removeAttribute("max");
    }
    document.getElementById("notaCantidad").textContent = disponible
        ? "Selecciona de 1 a " + producto.stock + " unidades, sin superar el stock."
        : "Este producto está agotado y no se puede agregar al carrito.";

    agregarCarrito.disabled = !disponible;
    notaCarrito.textContent = disponible ? "Puedes agregar productos sin iniciar sesión. Las existencias se descuentan al confirmar el pedido." : "No hay unidades disponibles.";
    detalleProducto.hidden = false;
}

// Agregar al carrito no modifica el inventario de SQL Server.
agregarCarrito.addEventListener("click", async () => {
    if (!productoActual || agregarCarrito.disabled) return;
    const unidades = cantidad.valueAsNumber;
    if (!Number.isInteger(unidades) || unidades < 1 || unidades > productoActual.stock) {
        notaCarrito.textContent = "Selecciona una cantidad entera dentro de las existencias disponibles.";
        return;
    }
    agregarCarrito.disabled = true;
    try {
        const anterior = productoActual;
        const vigente = await consultarApi("/productos/" + anterior.id);
        if (!vigente || vigente.id !== anterior.id) throw new Error("No se pudo verificar el producto.");
        if (vigente.precio !== anterior.precio || vigente.stock !== anterior.stock) {
            mostrarDetalle(vigente, categoriasSimilares);
            if (vigente.stock > 0) cantidad.value = String(Math.min(unidades, vigente.stock));
            notaCarrito.textContent = "El precio o las existencias cambiaron. Revisa los datos antes de agregar.";
            return;
        }
        const total = Carrito.agregar(vigente, unidades);
        notaCarrito.textContent = "Producto agregado. Tienes " + total + " unidad(es) de este producto en el carrito.";
    } catch (error) {
        notaCarrito.textContent = error.status === 404 ? "El producto ya no está disponible." :
            (error instanceof TypeError ? "No se pudo verificar el producto. Inténtalo de nuevo." : error.message);
        if (error.status === 404) {
            productoActual = null;
            cantidad.disabled = true;
        }
    } finally {
        agregarCarrito.disabled = !productoActual || productoActual.stock <= 0;
    }
});

function crearTarjetaSimilar(producto, categorias) {
    const tarjeta = crearElemento("article", "", "tarjeta-producto tarjeta-navegable");
    const nombre = crearElemento("h3", producto.nombre);
    const imagen = crearElemento("div", "", "imagen-producto");
    mostrarImagen(imagen, producto, true);
    const precio = crearElemento("p", "B/. " + producto.precio.toFixed(2), "precio");
    const categoria = crearElemento("p", obtenerCategoria(producto, categorias));
    const disponibilidad = crearElemento("p", obtenerDisponibilidad(producto), "disponibilidad");
    const enlace = crearElemento("a", "Ver detalle");
    enlace.href = "detalle-producto.html?id=" + encodeURIComponent(producto.id);
    enlace.className = "enlace-producto";
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.setAttribute("aria-label", "Ver detalle de " + producto.nombre + " (abre otra pestaña)");
    tarjeta.append(nombre, imagen, precio, categoria, disponibilidad, enlace);
    return tarjeta;
}

// Paginación responsive: 4 tarjetas en escritorio, 2 en tableta y 1 en móvil.
const anteriorSimilares = document.getElementById("anteriorSimilares");
const siguienteSimilares = document.getElementById("siguienteSimilares");
const estadoSimilares = document.getElementById("estadoSimilares");
let similaresActuales = [];
let categoriasSimilares = [];
let paginaSimilar = 0;
let cantidadPorPagina = 4;
function calcularCantidadPorPagina() {
    return window.innerWidth <= 480 ? 1 : window.innerWidth <= 900 ? 2 : 4;
}
function actualizarPaginaSimilar() {
    const paginas = Array.from(listaSimilares.children);
    if (!paginas.length) return;
    paginaSimilar = Math.max(0, Math.min(paginaSimilar, paginas.length - 1));
    listaSimilares.style.transform = `translateX(-${paginaSimilar * 100}%)`;
    paginas.forEach((pagina, indice) => {
        pagina.inert = indice !== paginaSimilar;
        pagina.setAttribute("aria-hidden", String(indice !== paginaSimilar));
    });
    const primero = paginaSimilar * cantidadPorPagina + 1;
    const ultimo = Math.min(primero + cantidadPorPagina - 1, similaresActuales.length);
    estadoSimilares.textContent = primero + "–" + ultimo + " de " + similaresActuales.length + " productos";
    anteriorSimilares.disabled = paginaSimilar === 0;
    siguienteSimilares.disabled = paginaSimilar === paginas.length - 1;
}
function construirPaginasSimilares(indiceInicial = 0) {
    cantidadPorPagina = calcularCantidadPorPagina();
    listaSimilares.style.setProperty("--columnas-similares", cantidadPorPagina);
    listaSimilares.replaceChildren();
    for (let i = 0; i < similaresActuales.length; i += cantidadPorPagina) {
        const pagina = crearElemento("div", "", "contenedor-productos pagina-similares");
        similaresActuales.slice(i, i + cantidadPorPagina).forEach(producto => pagina.append(crearTarjetaSimilar(producto, categoriasSimilares)));
        listaSimilares.append(pagina);
    }
    paginaSimilar = Math.floor(indiceInicial / cantidadPorPagina);
    actualizarPaginaSimilar();
}
function mostrarSimilares(productoActual, productos, categorias) {
    similaresActuales = productos.filter(producto => producto.id !== productoActual.id && producto.categoriaId === productoActual.categoriaId).slice(0, MAX_SIMILARES);
    categoriasSimilares = categorias;
    seccionSimilares.hidden = similaresActuales.length === 0;
    construirPaginasSimilares();
}
anteriorSimilares.addEventListener("click", () => { paginaSimilar--; actualizarPaginaSimilar(); });
siguienteSimilares.addEventListener("click", () => { paginaSimilar++; actualizarPaginaSimilar(); });
window.addEventListener("resize", () => {
    if (similaresActuales.length && calcularCantidadPorPagina() !== cantidadPorPagina) {
        construirPaginasSimilares(paginaSimilar * cantidadPorPagina);
    }
});

function mostrarEstado(texto, permitirReintento = false) {
    mensajeDetalle.textContent = texto;
    reintentarDetalle.hidden = !permitirReintento;
    estadoDetalle.hidden = false;
}

async function cargarDetalle() {
    productoActual = null;
    agregarCarrito.disabled = true;
    detalleProducto.hidden = true;
    seccionSimilares.hidden = true;
    mostrarEstado("Cargando producto…");

    if (!idParametro) {
        mostrarEstado("No has seleccionado un producto. Vuelve al catálogo y selecciona Ver detalle.");
        return;
    }
    if (!Number.isSafeInteger(idProducto) || idProducto <= 0) {
        mostrarEstado("El identificador del producto no es válido. Vuelve al catálogo.");
        return;
    }

    try {
        const producto = await consultarApi("/productos/" + idProducto);
        if (!producto || producto.id !== idProducto) {
            throw new Error("Formato de producto incorrecto.");
        }

        const [productos, categorias] = await Promise.all([
            consultarApi("/productos"),
            consultarApi("/categorias")
        ]);
        if (!Array.isArray(productos) || !Array.isArray(categorias)) {
            throw new Error("Formato de datos incorrecto.");
        }

        mostrarDetalle(producto, categorias);
        mostrarSimilares(producto, productos, categorias);
        estadoDetalle.hidden = true;
    } catch (error) {
        console.error("Error al cargar el detalle:", error);
        detalleProducto.hidden = true;
        seccionSimilares.hidden = true;
        if (error.status === 404 && error.ruta === "/productos/" + idProducto) {
            mostrarEstado("El producto solicitado no está disponible. Vuelve al catálogo.");
        } else {
            mostrarEstado("No se pudo cargar el producto. Inténtalo nuevamente.", true);
        }
    }
}

reintentarDetalle.addEventListener("click", cargarDetalle);
cargarDetalle();
