// Carrito local: no almacena contraseñas, cookies ni permisos.
const Carrito = (() => {
    const CLAVE = "CrochetParadise.Carrito.v1";
    const CLAVE_COMPROBANTE = "CrochetParadise.Comprobante.v1";
    const MAX_ENTERO = 2147483647;
    const entero = valor => Number.isInteger(valor) && valor > 0 && valor <= MAX_ENTERO;
    const precioValido = valor => Number.isFinite(valor) && valor > 0 && valor <= 99999999.99;

    function leer() {
        const texto = localStorage.getItem(CLAVE);
        if (texto === null) return { articulos: [], pendiente: null };
        const estado = JSON.parse(texto);
        if (!estado || !Array.isArray(estado.articulos) ||
            estado.articulos.some(a => !a || !entero(a.productoId) || !entero(a.cantidad)) ||
            new Set(estado.articulos.map(a => a.productoId)).size !== estado.articulos.length) {
            throw new Error("No se pudo leer el carrito guardado.");
        }
        const pendiente = estado.pendiente;
        if (pendiente && (!entero(pendiente.usuarioId) ||
            typeof pendiente.solicitudId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pendiente.solicitudId) ||
            !Array.isArray(pendiente.articulos) || !pendiente.articulos.length ||
            pendiente.articulos.some(a => !a || !entero(a.productoId) || !entero(a.cantidad) ||
                typeof a.nombre !== "string" || !precioValido(a.precio) || !Number.isInteger(a.stock) || a.stock < a.cantidad) ||
            !coinciden(estado.articulos, pendiente.articulos))) {
            throw new Error("No se pudo leer la solicitud de compra guardada. No repitas la compra.");
        }
        return { articulos: estado.articulos, pendiente: pendiente || null };
    }

    function guardar(estado) {
        localStorage.setItem(CLAVE, JSON.stringify(estado));
    }

    function editable() {
        const estado = leer();
        if (estado.pendiente) throw new Error("Hay una compra pendiente de verificar. Revisa la confirmación antes de cambiar el carrito.");
        return estado;
    }

    function agregar(producto, cantidad) {
        if (!entero(producto.id) || !entero(cantidad)) throw new Error("Selecciona una cantidad entera mayor que cero.");
        const estado = editable();
        const articulo = estado.articulos.find(a => a.productoId === producto.id);
        const total = (articulo?.cantidad || 0) + cantidad;
        if (!entero(total) || total > producto.stock) {
            throw new Error("No hay suficientes unidades. Ya tienes " + (articulo?.cantidad || 0) + " en el carrito y quedan " + producto.stock + " disponibles.");
        }
        if (articulo) articulo.cantidad = total;
        else estado.articulos.push({ productoId: producto.id, cantidad });
        guardar(estado);
        return total;
    }

    function cambiar(id, cantidad, stock) {
        const estado = editable();
        if (!entero(cantidad) || cantidad > stock) throw new Error("Introduce una cantidad entera entre 1 y " + stock + ".");
        const articulo = estado.articulos.find(a => a.productoId === id);
        if (!articulo) throw new Error("El artículo ya no está en el carrito.");
        articulo.cantidad = cantidad;
        guardar(estado);
    }

    function quitar(id) {
        const estado = editable();
        estado.articulos = estado.articulos.filter(a => a.productoId !== id);
        guardar(estado);
    }

    // El precio y las existencias se obtienen de la API, no del almacenamiento.
    function vista(articulos, productos) {
        if (!Array.isArray(productos)) throw new Error("No se pudo leer el catálogo de la API.");
        return articulos.map(a => {
            const producto = productos.find(p => p.id === a.productoId);
            const existe = !!producto && precioValido(producto.precio) && Number.isInteger(producto.stock) && producto.stock >= 0;
            return {
                productoId: a.productoId, cantidad: a.cantidad,
                nombre: existe ? producto.nombre : "Producto #" + a.productoId + " no disponible",
                imagen: existe ? producto.imagen : null,
                precio: existe ? producto.precio : null,
                stock: existe ? producto.stock : 0,
                valido: existe && a.cantidad <= producto.stock
            };
        });
    }

    function subtotal(articulo) {
        return Math.round(articulo.precio * 100) * articulo.cantidad;
    }
    function total(articulos) {
        return articulos.reduce((suma, a) => suma + (a.precio === null ? 0 : subtotal(a)), 0);
    }
    function monto(centavos) { return "B/. " + (centavos / 100).toFixed(2); }
    function totalValido(articulos) {
        const importe = total(articulos);
        // DECIMAL(12,2) del total del pedido.
        return Number.isSafeInteger(importe) && importe > 0 && importe <= 999999999999;
    }

    function coinciden(a, b) {
        return a.length === b.length && a.every(x => b.some(y => x.productoId === y.productoId && x.cantidad === y.cantidad));
    }

    function preparar(usuario, articulos) {
        const estado = leer();
        if (estado.pendiente) throw new Error("Ya existe una solicitud pendiente. Recarga la confirmación.");
        if (!entero(usuario.id) || !articulos.length || articulos.some(a => !a.valido) ||
            !totalValido(articulos) || !coinciden(estado.articulos, articulos)) {
            throw new Error("El carrito cambió o no es válido. Vuelve al carrito para revisarlo.");
        }
        const pendiente = {
            usuarioId: usuario.id,
            solicitudId: crypto.randomUUID(),
            articulos: articulos.map(a => ({ productoId: a.productoId, cantidad: a.cantidad, nombre: a.nombre, precio: a.precio, stock: a.stock })),
            duplicada: false
        };
        // Guardar antes del POST para conservar el mismo GUID incluso si se pierde la respuesta.
        estado.pendiente = pendiente;
        guardar(estado);
        return pendiente;
    }

    function datosPedido(pendiente) {
        return {
            solicitudId: pendiente.solicitudId,
            articulos: pendiente.articulos.map(a => ({ productoId: a.productoId, cantidad: a.cantidad, precioEsperado: a.precio, stockEsperado: a.stock }))
        };
    }

    function cambiarPendiente(pendiente, accion) {
        const estado = leer();
        if (estado.pendiente?.solicitudId !== pendiente.solicitudId || estado.pendiente.usuarioId !== pendiente.usuarioId) {
            throw new Error("La solicitud cambió en otra pestaña. Revisa el estado del pedido.");
        }
        if (accion === "duplicada") estado.pendiente.duplicada = true;
        else {
            estado.pendiente = null;
            if (accion === "exito") estado.articulos = [];
        }
        guardar(estado);
    }

    function guardarComprobante(usuario, pedido, pendiente) {
        sessionStorage.setItem(CLAVE_COMPROBANTE, JSON.stringify({
            usuarioId: usuario.id, id: pedido.id, total: pedido.total,
            articulos: pendiente.articulos.map(a => ({ nombre: a.nombre, cantidad: a.cantidad, precio: a.precio }))
        }));
    }

    function leerComprobante(usuario, id) {
        const texto = sessionStorage.getItem(CLAVE_COMPROBANTE);
        if (!texto) return null;
        const pedido = JSON.parse(texto);
        return pedido.usuarioId === usuario.id && pedido.id === id && entero(id) &&
            Number.isFinite(pedido.total) && pedido.total > 0 && Array.isArray(pedido.articulos) &&
            pedido.articulos.every(a => a && typeof a.nombre === "string" && entero(a.cantidad) && precioValido(a.precio)) ? pedido : null;
    }

    // Evitar envíos simultáneos desde pestañas del mismo origen en navegadores compatibles.
    async function bloquearCompra(accion) {
        if (navigator.locks) {
            return navigator.locks.request("CrochetParadise.Compra", { ifAvailable: true }, bloqueo => {
                if (!bloqueo) throw new Error("Ya se está confirmando un pedido en otra pestaña.");
                return accion();
            });
        }
        return accion();
    }

    return { CLAVE, leer, agregar, cambiar, quitar, vista, subtotal, total, monto, totalValido,
        coinciden, preparar, datosPedido, cambiarPendiente, guardarComprobante, leerComprobante, bloquearCompra };
})();
