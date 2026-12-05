// Foto local de cada cuenta. No guarda identidad, contraseña ni token de sesión.
const FotoPerfil = (() => {
    function clave(usuario) {
        if (!Number.isSafeInteger(usuario?.id) || usuario.id <= 0) {
            throw new Error("No se pudo identificar la cuenta.");
        }
        return "CrochetParadise.fotoPerfil.v1:" + API_BASE_URL + ":" + usuario.id;
    }

    function validarUrl(valor) {
        const texto = valor.trim();
        if (!texto || texto.length > 2048) throw new Error("Escribe una URL válida de imagen.");
        let url;
        try { url = new URL(texto); }
        catch { throw new Error("Escribe una URL válida de imagen."); }
        if (url.protocol !== "https:" || url.username || url.password) {
            throw new Error("Usa una URL HTTPS pública, sin credenciales.");
        }
        return url.href;
    }

    function leer(usuario) {
        try {
            const foto = localStorage.getItem(clave(usuario)) || "";
            if (!foto) return "";
            // Solo se aceptan las imágenes JPEG generadas por este módulo o URL HTTPS.
            if (foto.length <= 600000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(foto)) return foto;
            return validarUrl(foto);
        } catch { return ""; }
    }

    function guardar(usuario, foto) {
        try { localStorage.setItem(clave(usuario), foto); }
        catch { throw new Error("No se pudo guardar la foto. Comprueba el espacio y los permisos del navegador."); }
    }

    function quitar(usuario) {
        try { localStorage.removeItem(clave(usuario)); }
        catch { throw new Error("No se pudo quitar la foto del navegador."); }
    }

    function iniciales(usuario) {
        const letra = texto => Array.from(String(texto || "").trim())[0] || "";
        return (letra(usuario.nombre) + letra(usuario.apellido)).toUpperCase() || "CP";
    }

    function pintar(contenedor, usuario, foto) {
        if (!contenedor) return;
        contenedor.textContent = iniciales(usuario);
        if (!foto) return;
        const imagen = document.createElement("img");
        imagen.alt = "";
        imagen.referrerPolicy = "no-referrer";
        imagen.addEventListener("error", () => {
            if (imagen.parentElement === contenedor) contenedor.textContent = iniciales(usuario);
        }, { once: true });
        contenedor.replaceChildren(imagen);
        imagen.src = foto;
    }

    function cargarImagen(origen) {
        return new Promise((resolve, reject) => {
            const imagen = new Image();
            imagen.referrerPolicy = "no-referrer";
            const terminar = (error) => {
                clearTimeout(temporizador);
                imagen.onload = imagen.onerror = null;
                if (error) { imagen.removeAttribute("src"); reject(error); }
                else resolve(imagen);
            };
            const temporizador = setTimeout(() => terminar(new Error("La imagen tardó demasiado en cargar.")), 12000);
            imagen.onload = () => {
                if (!imagen.naturalWidth || !imagen.naturalHeight) terminar(new Error("La imagen no es válida."));
                else terminar();
            };
            imagen.onerror = () => terminar(new Error("No se pudo abrir la imagen. Comprueba el archivo o la URL directa."));
            imagen.src = origen;
        });
    }

    async function desdeUrl(valor) {
        const url = validarUrl(valor);
        await cargarImagen(url);
        return url;
    }

    async function desdeArchivo(archivo) {
        if (!archivo || !["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
            throw new Error("Selecciona una imagen JPG, PNG o WebP.");
        }
        if (archivo.size > 5 * 1024 * 1024) throw new Error("La imagen no debe superar 5 MB.");
        const urlTemporal = URL.createObjectURL(archivo);
        try {
            const imagen = await cargarImagen(urlTemporal);
            if (imagen.naturalWidth * imagen.naturalHeight > 40000000) {
                throw new Error("La imagen tiene demasiados píxeles. Reduce su tamaño.");
            }
            // Recorte cuadrado de 400 px para limitar el espacio ocupado.
            const lienzo = document.createElement("canvas");
            lienzo.width = lienzo.height = 400;
            const ctx = lienzo.getContext("2d");
            if (!ctx) throw new Error("No se pudo procesar la imagen.");
            const lado = Math.min(imagen.naturalWidth, imagen.naturalHeight);
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, 400, 400);
            ctx.drawImage(imagen, (imagen.naturalWidth - lado) / 2,
                (imagen.naturalHeight - lado) / 2, lado, lado, 0, 0, 400, 400);
            const foto = lienzo.toDataURL("image/jpeg", 0.82);
            if (foto.length > 600000 || !foto.startsWith("data:image/jpeg;base64,")) {
                throw new Error("No se pudo reducir el tamaño de la imagen.");
            }
            return foto;
        } finally { URL.revokeObjectURL(urlTemporal); }
    }

    return { leer, guardar, quitar, pintar, desdeUrl, desdeArchivo };
})();
