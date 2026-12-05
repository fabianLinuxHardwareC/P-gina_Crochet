// Formulario compartido para registrar y actualizar productos.
(() => {
    const formulario = document.getElementById("formProducto");
    const titulo = document.getElementById("tituloFormulario");
    const guardar = document.getElementById("guardarProducto");
    const mensaje = document.getElementById("mensaje");
    const vistaPrevia = document.getElementById("vistaPreviaProducto");
    const accionesCarga = document.getElementById("accionesCarga");
    const reintentar = document.getElementById("reintentarFormulario");
    const campos = formulario.elements;
    const parametros = new URLSearchParams(window.location.search);
    const editar = parametros.has("id");
    const id = Number(parametros.get("id"));
    let categorias = [];
    let productoOriginal = null;

    function MostrarMensaje(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = !texto;
    }

    function EsImagenValida(valor) {
        try {
            const url = new URL(valor);
            return valor.startsWith("https://") && url.protocol === "https:" &&
                !!url.hostname && !url.username && !url.password;
        } catch {
            return false;
        }
    }

    function MostrarVistaPrevia() {
        const url = campos.imagen.value.trim();
        vistaPrevia.textContent = "Imagen del producto";
        if (!url) return;
        if (!EsImagenValida(url)) {
            vistaPrevia.textContent = "Introduce una URL HTTPS válida.";
            return;
        }
        const imagen = document.createElement("img");
        imagen.alt = "Vista previa de la imagen del producto";
        imagen.referrerPolicy = "no-referrer";
        imagen.style.maxHeight = "360px";
        imagen.addEventListener("error", () => {
            if (vistaPrevia.contains(imagen)) vistaPrevia.textContent = "Imagen no disponible";
        }, { once: true });
        vistaPrevia.replaceChildren(imagen);
        imagen.src = url;
    }

    function CargarCategorias(lista) {
        categorias = lista;
        const selector = campos.categoria;
        selector.replaceChildren(new Option("Seleccionar categoría", ""));
        for (const categoria of categorias) {
            selector.append(new Option(categoria.nombre, String(categoria.id)));
        }
    }

    function MostrarProducto(producto) {
        campos.nombre.value = producto.nombre;
        campos.descripcion.value = producto.descripcion;
        campos.precio.value = Number(producto.precio).toFixed(2);
        campos.stock.value = producto.stock;
        campos.imagen.value = producto.imagen;
        campos.categoria.value = String(producto.categoriaId);
        MostrarVistaPrevia();
    }

    async function CargarFormulario() {
        formulario.hidden = true;
        guardar.disabled = true;
        accionesCarga.hidden = true;
        reintentar.hidden = false;
        titulo.textContent = editar ? "Editar producto" : "Crear producto";
        document.title = titulo.textContent + " | Administración | Crochet Paradise";
        MostrarMensaje("Consultando datos...");
        if (editar && (parametros.getAll("id").length !== 1 ||
            !/^[1-9]\d*$/.test(parametros.get("id")) ||
            !Number.isInteger(id) || id > 2147483647)) {
            MostrarMensaje("El identificador del producto no es válido.");
            accionesCarga.hidden = false;
            reintentar.hidden = true;
            return;
        }
        try {
            const lista = await consultarApi("/categorias");
            if (!Array.isArray(lista) || !lista.length) throw new Error("Categorías no disponibles.");
            CargarCategorias(lista);
            if (editar) {
                const producto = await consultarApi("/productos/" + id);
                if (!producto || producto.id !== id) throw new Error("Producto inválido.");
                productoOriginal = producto;
                MostrarProducto(producto);
            }
            formulario.hidden = false;
            guardar.disabled = false;
            MostrarMensaje("");
        } catch (error) {
            accionesCarga.hidden = false;
            if (editar && error.status === 404 && error.ruta === "/productos/" + id) {
                MostrarMensaje("El producto no existe o fue eliminado.");
                reintentar.hidden = true;
            } else {
                MostrarMensaje("No se pudieron cargar los datos del formulario. Verifica la conexión con la API.");
            }
        }
    }

    function DatosValidos(datos) {
        return datos.nombre.length > 0 && datos.nombre.length <= 150 &&
            datos.descripcion.length > 0 && datos.descripcion.length <= 500 &&
            Number.isFinite(datos.precio) && datos.precio >= 0.01 && datos.precio <= 99999999.99 &&
            Math.round(datos.precio * 100) / 100 === datos.precio &&
            campos.stock.value !== "" && Number.isInteger(datos.stock) &&
            datos.stock >= 0 && datos.stock <= 2147483647 &&
            categorias.some(categoria => categoria.id === datos.categoriaId) &&
            datos.imagen.length <= 1000 && EsImagenValida(datos.imagen);
    }

    function ProductoCambio(actual) {
        // Evitar guardar sobre datos que cambiaron desde que se abrió el formulario.
        return !actual || ["nombre", "descripcion", "precio", "stock", "imagen", "categoriaId"]
            .some(campo => actual[campo] !== productoOriginal[campo]);
    }

    async function GuardarProducto(evento) {
        evento.preventDefault();
        if (guardar.disabled || formulario.hidden || !formulario.reportValidity()) return;
        const datos = {
            nombre: campos.nombre.value.trim(),
            descripcion: campos.descripcion.value.trim(),
            precio: Number(campos.precio.value),
            stock: Number(campos.stock.value),
            imagen: campos.imagen.value.trim(),
            categoriaId: Number(campos.categoria.value)
        };
        if (!DatosValidos(datos)) {
            MostrarMensaje("Revisa el nombre, la descripción, la categoría, el precio, el stock y la URL HTTPS de la imagen.");
            return;
        }
        guardar.disabled = true;
        MostrarMensaje("Guardando producto...");
        // No reenviar automáticamente una escritura que pudo completarse en el servidor.
        let escrituraIniciada = false;
        try {
            if (editar) {
                const actual = await consultarApi("/productos/" + id);
                if (ProductoCambio(actual)) {
                    MostrarMensaje("Los datos del producto cambiaron. Vuelve al listado y abre la edición de nuevo para no sobrescribirlos.");
                    return;
                }
            }
            escrituraIniciada = true;
            if (editar) {
                await enviarApi("/productos/" + id, "PUT", datos);
                window.location.replace("productos.html?resultado=actualizado");
            } else {
                const resultado = await enviarApi("/productos", "POST", datos);
                if (!Number.isInteger(resultado?.id) || resultado.id <= 0) {
                    throw new Error("No se recibió el identificador del producto.");
                }
                window.location.replace("productos.html?resultado=creado");
            }
        } catch (error) {
            if (error.status === 400) {
                const errores = Object.values(error.errors || {}).flat()
                    .filter(texto => typeof texto === "string");
                MostrarMensaje(errores.length ? errores.join(" ") :
                    "No se pudo validar el producto. Revisa los datos, la categoría y la sesión.");
                guardar.disabled = false;
            } else if (error.status === 401 || error.status === 403) {
                MostrarMensaje("No tienes una sesión de administrador válida. Vuelve a iniciar sesión.");
            } else if (error.status === 404 && editar && error.ruta === "/productos/" + id) {
                MostrarMensaje("El producto ya no existe. Vuelve al listado.");
            } else if (escrituraIniciada) {
                MostrarMensaje("No se pudo confirmar el resultado. Vuelve al listado y comprueba el producto antes de intentar guardarlo otra vez.");
            } else {
                MostrarMensaje("No se pudo comprobar el producto. Verifica la conexión con la API y reintenta.");
                guardar.disabled = false;
            }
        }
    }

    formulario.addEventListener("submit", GuardarProducto);
    campos.imagen.addEventListener("change", MostrarVistaPrevia);
    reintentar.addEventListener("click", CargarFormulario);
    sesionPreparada.then(usuario => {
        if (usuario?.rol === "Administrador") CargarFormulario();
    });
})();
