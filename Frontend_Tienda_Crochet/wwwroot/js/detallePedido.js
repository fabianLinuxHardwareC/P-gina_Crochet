// Consulta del encabezado y los artículos de un pedido registrado.
(() => {
    const titulo = document.getElementById("tituloPedido");
    const fecha = document.getElementById("fechaPedido");
    const cliente = document.getElementById("clientePedido");
    const correo = document.getElementById("correoPedido");
    const tabla = document.getElementById("tablaDetallePedido");
    const total = document.getElementById("totalPedido");
    const resumen = document.getElementById("resumenTotal");
    const mensaje = document.getElementById("mensaje");
    const reintentar = document.getElementById("reintentarDetalle");
    const parametroId = new URLSearchParams(window.location.search).get("id");
    const id = Number(parametroId);

    function FormatearFecha(valor) {
        // Interpretar como UTC una fecha de SQL sin zona explícita.
        const utc = /(?:Z|[+-]\d{2}:\d{2})$/i.test(valor) ? valor : valor + "Z";
        const partes = new Intl.DateTimeFormat("es-PA", {
            timeZone: "America/Panama", day: "2-digit", month: "2-digit", year: "numeric"
        }).formatToParts(new Date(utc));
        const dia = partes.find(parte => parte.type === "day").value;
        const mes = partes.find(parte => parte.type === "month").value;
        const anio = partes.find(parte => parte.type === "year").value;
        return dia + "/" + mes + "/" + anio;
    }

    function MostrarMensaje(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = !texto;
    }

    function MostrarFila(texto) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 4;
        celda.textContent = texto;
        fila.append(celda);
        tabla.replaceChildren(fila);
    }

    function LimpiarDetalle() {
        for (const campo of [fecha, cliente, correo, resumen]) campo.hidden = true;
        fecha.textContent = "";
        cliente.textContent = "";
        correo.textContent = "";
        total.textContent = "";
    }

    function AgregarCelda(fila, texto) {
        const celda = document.createElement("td");
        celda.textContent = texto;
        fila.append(celda);
    }

    function MostrarPedido(resultado) {
        const pedido = resultado?.pedido;
        const detalles = resultado?.detalles;
        if (!pedido || pedido.id !== id || !Array.isArray(detalles)) {
            throw new Error("Detalle inválido.");
        }
        titulo.textContent = "Pedido #" + pedido.id;
        fecha.textContent = "Fecha (Panamá): " + FormatearFecha(pedido.fecha);
        cliente.textContent = "Cliente: " + pedido.nombreCliente;
        correo.textContent = pedido.correo;
        total.textContent = "B/. " + Number(pedido.total).toFixed(2);
        tabla.replaceChildren();
        for (const articulo of detalles) {
            const fila = document.createElement("tr");
            AgregarCelda(fila, articulo.nombreProducto);
            AgregarCelda(fila, articulo.cantidad);
            // Usar el precio histórico, subtotal y total entregados por la API.
            AgregarCelda(fila, "B/. " + Number(articulo.precioUnitario).toFixed(2));
            AgregarCelda(fila, "B/. " + Number(articulo.subtotal).toFixed(2));
            tabla.append(fila);
        }
        if (!detalles.length) MostrarFila("No hay artículos registrados para este pedido.");
        for (const campo of [fecha, cliente, correo, resumen]) campo.hidden = false;
    }

    async function CargarDetalle() {
        if (reintentar.disabled) return;
        LimpiarDetalle();
        MostrarMensaje("");
        reintentar.hidden = true;
        if (!/^\d+$/.test(parametroId || "") || !Number.isInteger(id) || id <= 0 || id > 2147483647) {
            titulo.textContent = "Pedido no seleccionado";
            MostrarFila("No hay un identificador válido.");
            MostrarMensaje("Regresa al listado y selecciona un pedido.");
            return;
        }
        titulo.textContent = "Consultando pedido...";
        MostrarFila("Consultando artículos...");
        reintentar.disabled = true;
        try {
            const resultado = await consultarApi("/pedidos/" + id);
            MostrarPedido(resultado);
        } catch (error) {
            LimpiarDetalle();
            titulo.textContent = "Pedido no disponible";
            MostrarFila("No se pudo cargar el detalle.");
            if (error.status === 404) {
                MostrarMensaje("El pedido solicitado no existe. Regresa al listado.");
            } else if (error.status === 401 || error.status === 403) {
                MostrarMensaje("No tienes una sesión de administrador válida. Vuelve a iniciar sesión.");
            } else {
                MostrarMensaje("No se pudo consultar el pedido. Verifica la conexión con la API.");
                reintentar.hidden = false;
            }
        } finally {
            reintentar.disabled = false;
        }
    }

    sesionPreparada.then(usuario => {
        if (usuario?.rol !== "Administrador") return;
        reintentar.addEventListener("click", CargarDetalle);
        CargarDetalle();
    });
})();
