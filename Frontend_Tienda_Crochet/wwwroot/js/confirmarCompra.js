// Confirmación: una solicitud por compra, validada y registrada por la API.
(() => {
    const confirmar = document.getElementById("confirmarPedido");
    const resolver = document.getElementById("resolverDuplicada");
    const mensaje = document.getElementById("mensaje");
    const tabla = document.getElementById("articulosPedido");
    let usuario;
    let articulos = [];
    let pendiente = null;
    let enviando = false;
    let requiereRevision = false;

    function mostrarMensaje(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = !texto;
    }
    function mostrarArticulos(lista) {
        tabla.replaceChildren();
        for (const a of lista) {
            const fila = document.createElement("tr");
            const columnas = [a.nombre, a.cantidad,
                a.precio === null ? "—" : Carrito.monto(Math.round(a.precio * 100)),
                a.precio === null ? "—" : Carrito.monto(Carrito.subtotal(a))];
            for (const texto of columnas) {
                const celda = document.createElement("td");
                celda.textContent = String(texto);
                fila.append(celda);
            }
            tabla.append(fila);
        }
        const total = Carrito.total(lista);
        document.getElementById("totalPedido").textContent = Number.isSafeInteger(total) ? Carrito.monto(total) : "—";
    }
    function informarDuplicada() {
        confirmar.disabled = true;
        resolver.hidden = false;
        mostrarMensaje("La API indica que esta solicitud ya fue registrada. No se enviará otra vez. Verifica el pedido con administración; no hay una consulta de comprobante para clientes. El carrito se ha conservado.");
    }
    function mostrarPendiente(solicitud) {
        pendiente = solicitud;
        confirmar.disabled = true;
        if (pendiente.usuarioId !== usuario.id) {
            mostrarMensaje("Hay una solicitud pendiente de otro cliente. Inicia sesión con la cuenta que realizó la compra para verificarla.");
            return;
        }
        mostrarArticulos(pendiente.articulos);
        if (pendiente.duplicada) informarDuplicada();
        else {
            confirmar.textContent = "Reintentar la misma solicitud";
            confirmar.disabled = false;
            mostrarMensaje("Hay una compra sin respuesta confirmada. Puedes reintentar la misma solicitud sin generar un nuevo identificador.");
        }
    }
    async function cargar() {
        confirmar.disabled = true;
        try {
            usuario = await sesionPreparada;
            if (!usuario || usuario.rol !== "Cliente") return;
            document.getElementById("nombreCliente").textContent = usuario.nombre + " " + usuario.apellido;
            document.getElementById("correoCliente").textContent = usuario.correo;
            const estado = Carrito.leer();
            if (estado.pendiente) { mostrarPendiente(estado.pendiente); return; }
            if (!estado.articulos.length) { mostrarMensaje("El carrito está vacío. Agrega productos antes de confirmar."); return; }
            articulos = Carrito.vista(estado.articulos, await consultarApi("/productos"));
            mostrarArticulos(articulos);
            if (articulos.some(a => !a.valido) || !Carrito.totalValido(articulos)) {
                mostrarMensaje("El carrito contiene cantidades, existencias o importes no válidos. Vuelve al carrito para revisarlo.");
                return;
            }
            mostrarMensaje("Se consultaron los precios y existencias actuales. Revisa el resumen antes de confirmar.");
            if (!requiereRevision) confirmar.disabled = false;
        } catch {
            mostrarMensaje("No se pudo verificar el carrito. Vuelve al carrito o recarga la página antes de confirmar.");
        }
    }

    async function completar(pedido, solicitud) {
        // Un resultado válido es la confirmación del servidor, no un cálculo local.
        let comprobanteGuardado = true;
        try { Carrito.guardarComprobante(usuario, pedido, solicitud); }
        catch { comprobanteGuardado = false; }
        try { Carrito.cambiarPendiente(solicitud, "exito"); }
        catch {
            requiereRevision = true;
            mostrarMensaje("Pedido #" + pedido.id + " registrado por " + Carrito.monto(Math.round(pedido.total * 100)) + ". No se pudo actualizar el carrito local. No repitas la compra; verifica el pedido con administración.");
            return;
        }
        if (comprobanteGuardado) window.location.replace("pedido-registrado.html?id=" + encodeURIComponent(pedido.id));
        else {
            requiereRevision = true;
            mostrarMensaje("Pedido #" + pedido.id + " registrado correctamente. Total: " + Carrito.monto(Math.round(pedido.total * 100)) + ". El navegador no pudo conservar el comprobante, pero el pedido fue guardado y el carrito se vació.");
        }
    }

    async function enviarPedido() {
        const actual = await consultarUsuarioActual();
        if (!actual || actual.rol !== "Cliente" || actual.id !== usuario.id) {
            requiereRevision = true;
            mostrarMensaje("La sesión cambió o expiró. Inicia sesión de nuevo. El carrito se conservará.");
            return;
        }
        const estado = Carrito.leer();
        const esNueva = !pendiente;
        if (pendiente) {
            if (estado.pendiente?.solicitudId !== pendiente.solicitudId || estado.pendiente.usuarioId !== usuario.id || estado.pendiente.duplicada) {
                throw new Error("La solicitud cambió. Recarga la página para verificarla.");
            }
            pendiente = estado.pendiente;
        } else {
            pendiente = Carrito.preparar(usuario, articulos);
        }
        const solicitud = pendiente;
        mostrarMensaje("Registrando pedido...");
        let pedido;
        try {
            pedido = await enviarApi("/pedidos", "POST", Carrito.datosPedido(solicitud));
            if (!pedido || !Number.isInteger(pedido.id) || pedido.id <= 0 || !Number.isFinite(pedido.total) || pedido.total <= 0) {
                throw new Error("La respuesta del pedido no se pudo confirmar.");
            }
        } catch (error) {
            const conflicto = error.status === 409 && error.ruta === "/pedidos";
            if (conflicto && error.message === "Esta solicitud ya fue registrada.") {
                Carrito.cambiarPendiente(solicitud, "duplicada");
                pendiente.duplicada = true;
                requiereRevision = true;
                informarDuplicada();
            } else if (conflicto && error.message === "El producto, precio o stock cambio. Revise el carrito.") {
                // SQL comprueba el GUID antes del stock: esta solicitud no se registró.
                Carrito.cambiarPendiente(solicitud, "rechazo");
                pendiente = null;
                requiereRevision = true;
                mostrarMensaje("Cambió el precio, stock o disponibilidad de un producto. Vuelve al carrito y revisa los datos. No se registró este pedido.");
            } else if (esNueva && [400, 401, 403].includes(error.status)) {
                // Rechazo de la primera solicitud: conservar artículos sin bloquear una nueva revisión.
                Carrito.cambiarPendiente(solicitud, "rechazo");
                pendiente = null;
                requiereRevision = true;
                mostrarMensaje("La API rechazó la solicitud (" + error.status + "). Verifica la sesión y los datos. Vuelve al carrito antes de intentar otra compra.");
            } else {
                // Sin certeza del resultado, conservar el GUID y exactamente los mismos artículos.
                confirmar.textContent = "Reintentar la misma solicitud";
                mostrarMensaje("No se pudo confirmar el resultado. El carrito y el identificador se conservaron. Reintenta la misma solicitud; no inicies otra compra.");
            }
            return;
        }
        await completar(pedido, solicitud);
        requiereRevision = true;
    }

    confirmar.addEventListener("click", async () => {
        if (enviando || confirmar.disabled || requiereRevision) return;
        enviando = true;
        confirmar.disabled = true;
        try {
            await Carrito.bloquearCompra(enviarPedido);
        } catch (error) {
            requiereRevision = true;
            mostrarMensaje((error.message || "No se pudo registrar el pedido.") + " Recarga la página para comprobar el estado. No repitas una compra sin verificarla.");
        } finally {
            enviando = false;
            confirmar.disabled = requiereRevision || !!pendiente?.duplicada;
        }
    });

    // El backend no ofrece al cliente un endpoint para recuperar un pedido por GUID.
    resolver.addEventListener("click", () => {
        if (!pendiente?.duplicada || pendiente.usuarioId !== usuario?.id) return;
        if (!window.confirm("La API indicó que el pedido ya existe. ¿Confirmaste el registro con administración? Se conservarán los artículos para que puedas quitarlos manualmente. No vuelvas a comprar los mismos artículos por error.")) return;
        try {
            Carrito.cambiarPendiente(pendiente, "rechazo");
            window.location.replace("carrito.html");
        } catch (error) { mostrarMensaje(error.message); }
    });

    window.addEventListener("storage", evento => {
        if ((evento.key === Carrito.CLAVE || evento.key === null) && !enviando) {
            requiereRevision = true;
            confirmar.disabled = true;
            resolver.hidden = true;
            mostrarMensaje("El carrito o el pedido cambió en otra pestaña. Recarga esta página antes de continuar.");
        }
    });
    cargar();
})();
