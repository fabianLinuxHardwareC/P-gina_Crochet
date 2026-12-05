// Mostrar y modificar el carrito con los datos actuales del catálogo.
(() => {
    const tabla = document.getElementById("articulosCarrito");
    const estadoCarrito = document.getElementById("estadoCarrito");
    const cantidadCarrito = document.getElementById("cantidadCarrito");
    const totalCarrito = document.getElementById("totalCarrito");
    const aviso = document.getElementById("avisoAccesoCarrito");
    const acceso = document.getElementById("accesoCarrito");
    const autenticado = document.getElementById("carritoAutenticado");
    const mensaje = document.getElementById("mensaje");
    const reintentar = document.getElementById("reintentarCarrito");
    let usuario;
    let productos = [];
    let cargando = false;

    function mostrarMensaje(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = !texto;
    }
    function elemento(etiqueta, texto, clase) {
        const nodo = document.createElement(etiqueta);
        nodo.textContent = texto;
        if (clase) nodo.className = clase;
        return nodo;
    }
    function boton(texto, etiqueta, deshabilitado, accion) {
        const control = elemento("button", texto);
        control.type = "button";
        control.setAttribute("aria-label", etiqueta);
        control.disabled = deshabilitado;
        control.addEventListener("click", accion);
        return control;
    }
    function modificar(accion) {
        try {
            accion();
            mostrarMensaje("");
        } catch (error) {
            mostrarMensaje(error.message || "No se pudo modificar el carrito.");
        }
        try { mostrarCarrito(); } catch { cargar(); }
    }
    function fila(articulo, bloqueado) {
        const renglon = document.createElement("tr");
        const producto = document.createElement("td");
        const miniatura = elemento("span", "Img.", "imagen-miniatura");
        if (typeof articulo.imagen === "string" && articulo.imagen.startsWith("https://")) {
            const imagen = document.createElement("img");
            imagen.alt = "";
            imagen.width = 42;
            imagen.height = 42;
            imagen.style.objectFit = "cover";
            imagen.style.borderRadius = "6px";
            imagen.loading = "lazy";
            imagen.referrerPolicy = "no-referrer";
            imagen.addEventListener("error", () => { miniatura.textContent = "Img."; }, { once: true });
            miniatura.replaceChildren(imagen);
            imagen.src = articulo.imagen;
        }
        producto.append(miniatura, document.createTextNode(articulo.nombre));
        if (!articulo.valido) producto.append(elemento("p", articulo.stock > 0 ? "Disponibles: " + articulo.stock + ". Ajusta la cantidad." : "Sin existencias o no disponible."));
        const precio = elemento("td", articulo.precio === null ? "—" : Carrito.monto(Math.round(articulo.precio * 100)));
        const celdaCantidad = document.createElement("td");
        const control = elemento("div", "", "control-cantidad");
        const entrada = document.createElement("input");
        entrada.type = "number";
        entrada.min = "1";
        entrada.max = String(articulo.stock);
        entrada.step = "1";
        entrada.value = String(articulo.cantidad);
        entrada.disabled = bloqueado || articulo.stock <= 0;
        entrada.setAttribute("aria-label", "Cantidad de " + articulo.nombre);
        const actualizar = valor => modificar(() => Carrito.cambiar(articulo.productoId, valor, articulo.stock));
        entrada.addEventListener("change", () => actualizar(entrada.valueAsNumber));
        entrada.addEventListener("keydown", evento => { if (evento.key === "Enter") { evento.preventDefault(); entrada.blur(); } });
        control.append(
            boton("−", "Disminuir cantidad de " + articulo.nombre, bloqueado || articulo.cantidad <= 1 || articulo.stock <= 0, () => actualizar(Math.min(articulo.cantidad - 1, articulo.stock))),
            entrada,
            boton("+", "Aumentar cantidad de " + articulo.nombre, bloqueado || articulo.cantidad >= articulo.stock, () => actualizar(articulo.cantidad + 1))
        );
        celdaCantidad.append(control);
        const subtotal = elemento("td", articulo.precio === null ? "—" : Carrito.monto(Carrito.subtotal(articulo)));
        const accion = document.createElement("td");
        accion.append(boton("Quitar", "Quitar " + articulo.nombre, bloqueado, () => modificar(() => Carrito.quitar(articulo.productoId))));
        renglon.append(producto, precio, celdaCantidad, subtotal, accion);
        return renglon;
    }
    function mostrarCarrito() {
        const estado = Carrito.leer();
        const articulos = Carrito.vista(estado.articulos, productos);
        const pendiente = estado.pendiente;
        tabla.replaceChildren(...articulos.map(a => fila(a, !!pendiente)));
        const unidades = articulos.reduce((suma, a) => suma + a.cantidad, 0);
        cantidadCarrito.textContent = unidades + (unidades === 1 ? " artículo" : " artículos");
        const total = Carrito.total(articulos);
        totalCarrito.textContent = Number.isSafeInteger(total) ? Carrito.monto(total) : "—";
        estadoCarrito.textContent = !articulos.length ? "Tu carrito está vacío." : "";
        estadoCarrito.hidden = articulos.length > 0;
        aviso.hidden = false;
        acceso.hidden = true;
        autenticado.hidden = true;
        const enlaceConfirmar = autenticado.querySelector("a");
        enlaceConfirmar.textContent = pendiente ? "Revisar pedido pendiente" : "Continuar a confirmación";
        if (pendiente) {
            aviso.textContent = "Hay un pedido pendiente de verificar. El carrito se conservará hasta resolverlo.";
            if (usuario?.rol === "Cliente" && usuario.id === pendiente.usuarioId) autenticado.hidden = false;
            else if (usuario === null) { acceso.hidden = false; aviso.textContent += " Inicia sesión con el cliente que lo solicitó."; }
        } else if (!articulos.length) {
            aviso.textContent = "";
            aviso.hidden = true;
        } else if (articulos.some(a => !a.valido) || !Carrito.totalValido(articulos)) {
            aviso.textContent = "Revisa las cantidades, existencias o el importe de los artículos antes de continuar.";
        } else if (usuario === undefined) {
            aviso.textContent = "No se pudo comprobar tu sesión. Recarga la página antes de confirmar.";
        } else if (usuario === null) {
            aviso.textContent = "Inicia sesión para confirmar el pedido. Tu carrito se conservará.";
            acceso.hidden = false;
        } else if (usuario.rol === "Cliente") {
            aviso.textContent = "Revisa tu carrito antes de confirmar la compra simulada.";
            autenticado.hidden = false;
        } else {
            aviso.textContent = "La cuenta administrativa no puede confirmar pedidos.";
        }
    }
    async function cargar() {
        if (cargando) return;
        cargando = true;
        tabla.replaceChildren();
        acceso.hidden = autenticado.hidden = true;
        reintentar.hidden = true;
        estadoCarrito.hidden = false;
        aviso.hidden = true;
        estadoCarrito.textContent = "Cargando carrito...";
        try {
            usuario = await sesionPreparada;
            const estado = Carrito.leer();
            productos = estado.articulos.length ? await consultarApi("/productos") : [];
            mostrarCarrito();
        } catch {
            estadoCarrito.textContent = "No se pudo cargar el carrito. Comprueba la API y el almacenamiento del navegador.";
            aviso.textContent = "No se puede confirmar la compra sin verificar el carrito.";
            aviso.hidden = false;
            cantidadCarrito.textContent = "—";
            totalCarrito.textContent = "—";
            reintentar.hidden = false;
        } finally {
            cargando = false;
        }
    }
    reintentar.addEventListener("click", cargar);
    window.addEventListener("storage", evento => { if (evento.key === Carrito.CLAVE || evento.key === null) cargar(); });
    cargar();
})();
