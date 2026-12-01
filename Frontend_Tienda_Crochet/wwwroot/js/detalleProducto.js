// Detalle temporal del producto. Utiliza la misma fuente de datos del catálogo.
const MAX_SIMILARES = 4;
const estadoDetalle = document.getElementById("estadoDetalle");
const mensajeDetalle = document.getElementById("mensajeDetalle");
const reintentarDetalle = document.getElementById("reintentarDetalle");
const detalleProducto = document.getElementById("detalleProducto");
const seccionSimilares = document.getElementById("seccionSimilares");
const listaSimilares = document.getElementById("listaSimilares");
const cantidad = document.getElementById("cantidad");

// El ID llega desde el enlace «Ver detalle» del catálogo.
const idProducto = new URLSearchParams(window.location.search).get("id");

function crearElemento(etiqueta, texto, clase) {
    const elemento = document.createElement(etiqueta);
    elemento.textContent = texto;
    if (clase) {
        elemento.className = clase;
    }
    return elemento;
}

function esProductoVisible(producto) {
    return producto.estado === "activo" && producto.reservadoParaEmprendimiento === false;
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
    document.title = producto.nombre + " | Tienda Web de Crochet";
    document.getElementById("nombreProducto").textContent = producto.nombre;
    document.getElementById("categoriaProducto").textContent = obtenerCategoria(producto, categorias);
    document.getElementById("precioProducto").textContent = "B/. " + producto.precio.toFixed(2);
    document.getElementById("descripcionProducto").textContent = producto.descripcion;

    const stock = document.getElementById("stockProducto");
    stock.textContent = obtenerDisponibilidad(producto);
    stock.classList.toggle("agotado", producto.stock <= 0);
    mostrarImagen(document.getElementById("imagenProducto"), producto);

    // La cantidad queda preparada para la futura implementación del carrito.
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

    // No se simula una compra ni se modifica el inventario en esta etapa.
    document.getElementById("agregarCarrito").disabled = true;
    detalleProducto.hidden = false;
}

function crearTarjetaSimilar(producto, categorias) {
    const tarjeta = crearElemento("article", "", "tarjeta-producto");
    const nombre = crearElemento("h3", producto.nombre);
    const imagen = crearElemento("div", "", "imagen-producto");
    mostrarImagen(imagen, producto, true);
    const precio = crearElemento("p", "B/. " + producto.precio.toFixed(2), "precio");
    const categoria = crearElemento("p", obtenerCategoria(producto, categorias));
    const disponibilidad = crearElemento("p", obtenerDisponibilidad(producto), "disponibilidad");
    const enlace = crearElemento("a", "Ver detalle");
    enlace.href = "detalle-producto.html?id=" + encodeURIComponent(producto.id);
    enlace.setAttribute("aria-label", "Ver detalle de " + producto.nombre);
    tarjeta.append(nombre, imagen, precio, categoria, disponibilidad, enlace);
    return tarjeta;
}

function mostrarSimilares(productoActual, productos, categorias) {
    // Hasta cuatro productos activos de la misma categoría, sin repetir el actual.
    const similares = productos.filter(producto =>
        producto.id !== productoActual.id && producto.categoriaId === productoActual.categoriaId
    ).slice(0, MAX_SIMILARES);

    listaSimilares.replaceChildren();
    similares.forEach(producto => listaSimilares.append(crearTarjetaSimilar(producto, categorias)));
    seccionSimilares.hidden = similares.length === 0;
}

function mostrarEstado(texto, permitirReintento = false) {
    mensajeDetalle.textContent = texto;
    reintentarDetalle.hidden = !permitirReintento;
    estadoDetalle.hidden = false;
}

async function cargarDetalle() {
    detalleProducto.hidden = true;
    seccionSimilares.hidden = true;
    mostrarEstado("Cargando producto…");

    if (!idProducto) {
        mostrarEstado("No has seleccionado un producto. Vuelve al catálogo y selecciona Ver detalle.");
        return;
    }

    try {
        const respuesta = await fetch("datos/productos.json");
        if (!respuesta.ok) {
            throw new Error("Error HTTP " + respuesta.status);
        }
        const datos = await respuesta.json();
        if (!Array.isArray(datos.productos) || !Array.isArray(datos.categorias)) {
            throw new Error("Formato de datos incorrecto.");
        }

        const productos = datos.productos.filter(esProductoVisible);
        const producto = productos.find(item => item.id === idProducto);
        if (!producto) {
            mostrarEstado("El producto solicitado no está disponible. Vuelve al catálogo.");
            return;
        }

        mostrarDetalle(producto, datos.categorias);
        mostrarSimilares(producto, productos, datos.categorias);
        estadoDetalle.hidden = true;
    } catch (error) {
        console.error("Error al cargar el detalle:", error);
        detalleProducto.hidden = true;
        seccionSimilares.hidden = true;
        mostrarEstado("No se pudo cargar el producto. Inténtalo nuevamente.", true);
    }
}

reintentarDetalle.addEventListener("click", cargarDetalle);
cargarDetalle();
