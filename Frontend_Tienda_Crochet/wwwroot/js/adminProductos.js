// Consulta y eliminación de productos desde el panel administrativo.
(() => {
    const tabla = document.getElementById("tablaProductos");
    const mensaje = document.getElementById("mensaje");
    const reintentar = document.getElementById("reintentarProductos");
    let ocupado = false;
    let accesoVigente = true;

    function MostrarMensaje(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = !texto;
    }

    function MostrarFila(texto) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 5;
        celda.textContent = texto;
        fila.append(celda);
        tabla.replaceChildren(fila);
    }

    function AgregarCelda(fila, texto) {
        const celda = document.createElement("td");
        celda.textContent = texto;
        fila.append(celda);
        return celda;
    }

    function MostrarProductos(productos) {
        tabla.replaceChildren();
        if (!productos.length) {
            MostrarFila("No hay productos registrados.");
            return;
        }
        for (const producto of productos) {
            const fila = document.createElement("tr");
            AgregarCelda(fila, producto.nombre);
            AgregarCelda(fila, producto.categoria);
            AgregarCelda(fila, "B/. " + Number(producto.precio).toFixed(2));
            AgregarCelda(fila, producto.stock);
            const acciones = AgregarCelda(fila, "");

            const editar = document.createElement("a");
            editar.className = "boton";
            editar.href = "formulario-producto.html?id=" + encodeURIComponent(producto.id);
            editar.textContent = "Editar";

            const eliminar = document.createElement("button");
            eliminar.type = "button";
            eliminar.textContent = "Eliminar";
            eliminar.setAttribute("aria-label", "Eliminar " + producto.nombre);
            eliminar.addEventListener("click", () => EliminarProducto(producto));
            acciones.append(editar, " ", eliminar);
            tabla.append(fila);
        }
    }

    function BloquearEliminacion(bloquear) {
        tabla.querySelectorAll("button").forEach(boton => {
            boton.disabled = bloquear || !accesoVigente;
        });
    }

    async function CargarProductos(aviso = "") {
        MostrarFila("Consultando productos...");
        MostrarMensaje(aviso);
        reintentar.hidden = true;
        reintentar.disabled = true;
        try {
            const productos = await consultarApi("/productos");
            if (!Array.isArray(productos)) throw new Error("Lista inválida.");
            MostrarProductos(productos);
        } catch {
            MostrarFila("No se pudo consultar el inventario.");
            MostrarMensaje((aviso ? aviso + " " : "") +
                "No se pudo cargar el listado. Verifica la conexión con la API.");
            reintentar.hidden = false;
        } finally {
            reintentar.disabled = false;
        }
    }

    async function EliminarProducto(producto) {
        if (ocupado || !accesoVigente) return;
        if (!window.confirm("¿Eliminar el producto «" + producto.nombre + "»?")) return;
        ocupado = true;
        BloquearEliminacion(true);
        reintentar.hidden = true;
        MostrarMensaje("Eliminando producto...");
        try {
            // La API exige rol Administrador y comprueba el historial de pedidos.
            await enviarApi("/productos/" + producto.id, "DELETE");
            await CargarProductos("Producto eliminado correctamente.");
        } catch (error) {
            if (error.status === 409 && error.ruta === "/productos/" + producto.id) {
                MostrarMensaje("El producto tiene pedidos asociados y no puede eliminarse.");
            } else if (error.status === 401 || error.status === 403) {
                accesoVigente = false;
                MostrarMensaje("No tienes una sesión de administrador válida. Vuelve a iniciar sesión.");
            } else if (error.status === 404 && error.ruta === "/productos/" + producto.id) {
                await CargarProductos("El producto ya no está disponible.");
            } else if (error.status === 400) {
                MostrarMensaje("No se pudo validar la eliminación. Recarga el listado e inténtalo de nuevo.");
                reintentar.hidden = false;
            } else {
                MostrarMensaje("No se pudo confirmar la eliminación. Actualiza el listado antes de repetirla.");
                reintentar.hidden = false;
            }
        } finally {
            ocupado = false;
            BloquearEliminacion(!reintentar.hidden);
        }
    }

    reintentar.addEventListener("click", async () => {
        if (ocupado || !accesoVigente) return;
        ocupado = true;
        try {
            await CargarProductos();
        } finally {
            ocupado = false;
            BloquearEliminacion(!reintentar.hidden);
        }
    });

    // Esperar la comprobación de la sesión real antes de cargar el panel.
    sesionPreparada.then(async usuario => {
        if (usuario?.rol !== "Administrador") return;
        const resultado = new URLSearchParams(window.location.search).get("resultado");
        const aviso = resultado === "creado" ? "Producto registrado correctamente."
            : resultado === "actualizado" ? "Producto actualizado correctamente." : "";
        await CargarProductos(aviso);
    });
})();
