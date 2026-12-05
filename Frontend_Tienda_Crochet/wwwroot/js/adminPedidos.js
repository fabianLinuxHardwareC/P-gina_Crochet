// Consulta de pedidos para el administrador.
(() => {
    const tabla = document.getElementById("tablaPedidos");
    const mensaje = document.getElementById("mensaje");
    const reintentar = document.getElementById("reintentarPedidos");

    function FormatearFecha(fecha) {
        // SQL Server guarda UTC; DateTime puede llegar sin zona horaria.
        const valor = /(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha) ? fecha : fecha + "Z";
        const partes = new Intl.DateTimeFormat("es-PA", {
            timeZone: "America/Panama", day: "2-digit", month: "2-digit", year: "numeric"
        }).formatToParts(new Date(valor));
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

    function MostrarPedidos(pedidos) {
        tabla.replaceChildren();
        if (!pedidos.length) {
            MostrarFila("No hay pedidos registrados.");
            return;
        }
        // Conservar el orden que entrega el procedimiento almacenado.
        for (const pedido of pedidos) {
            const fila = document.createElement("tr");
            AgregarCelda(fila, "#" + pedido.id);
            AgregarCelda(fila, FormatearFecha(pedido.fecha));
            AgregarCelda(fila, pedido.nombreCliente);
            AgregarCelda(fila, "B/. " + Number(pedido.total).toFixed(2));
            const acciones = AgregarCelda(fila, "");
            const detalle = document.createElement("a");
            detalle.className = "boton";
            detalle.href = "detalle-pedido.html?id=" + encodeURIComponent(pedido.id);
            detalle.textContent = "Ver detalle";
            detalle.setAttribute("aria-label", "Ver detalle del pedido " + pedido.id);
            acciones.append(detalle);
            tabla.append(fila);
        }
    }

    async function CargarPedidos() {
        if (reintentar.disabled) return;
        reintentar.disabled = true;
        reintentar.hidden = true;
        MostrarFila("Consultando pedidos...");
        MostrarMensaje("");
        try {
            const pedidos = await consultarApi("/pedidos");
            if (!Array.isArray(pedidos)) throw new Error("Lista inválida.");
            MostrarPedidos(pedidos);
        } catch (error) {
            MostrarFila("No se pudo consultar el listado de pedidos.");
            if (error.status === 401 || error.status === 403) {
                MostrarMensaje("No tienes una sesión de administrador válida. Vuelve a iniciar sesión.");
            } else {
                MostrarMensaje("Verifica la conexión con la API e inténtalo nuevamente.");
                reintentar.hidden = false;
            }
        } finally {
            reintentar.disabled = false;
        }
    }

    // Esperar la comprobación de la sesión; la API también exige Administrador.
    sesionPreparada.then(usuario => {
        if (usuario?.rol !== "Administrador") return;
        reintentar.addEventListener("click", CargarPedidos);
        CargarPedidos();
    });
})();
