// Mostrar el resultado confirmado del POST, en la pestaña que hizo la compra.
(async () => {
    const aviso = document.getElementById("sinComprobante");
    const volver = document.getElementById("volverSinComprobante");
    try {
        const usuario = await sesionPreparada;
        if (!usuario || usuario.rol !== "Cliente") return;
        const id = Number(new URLSearchParams(window.location.search).get("id"));
        const pedido = Carrito.leerComprobante(usuario, id);
        if (!pedido) {
            aviso.textContent = "No hay un comprobante disponible para este pedido en esta pestaña. No se ha realizado ninguna compra desde esta pantalla.";
            volver.hidden = false;
            return;
        }
        document.getElementById("numeroPedido").textContent = "Pedido #" + pedido.id;
        const tabla = document.getElementById("articulosPedido");
        tabla.replaceChildren();
        for (const a of pedido.articulos) {
            const fila = document.createElement("tr");
            for (const texto of [a.nombre, a.cantidad, Carrito.monto(Carrito.subtotal(a))]) {
                const celda = document.createElement("td");
                celda.textContent = String(texto);
                fila.append(celda);
            }
            tabla.append(fila);
        }
        document.getElementById("totalPedido").textContent = Carrito.monto(Math.round(pedido.total * 100));
        aviso.hidden = true;
        document.getElementById("comprobante").hidden = false;
    } catch {
        aviso.textContent = "No se pudo recuperar el comprobante local. Verifica el pedido con administración antes de repetir la compra.";
        volver.hidden = false;
    }
})();
