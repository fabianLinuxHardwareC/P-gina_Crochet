// Los datos de la cuenta proceden de la sesión validada por la API.
(async () => {
    const usuario = await sesionPreparada;
    if (!usuario) return;
    const porId = id => document.getElementById(id);
    const avatar = porId("fotoPerfil");
    const url = porId("urlFoto");
    const archivo = porId("archivoFoto");
    const guardarUrl = porId("guardarUrl");
    const guardarArchivo = porId("guardarArchivo");
    const quitarFoto = porId("quitarFoto");
    const mensaje = porId("mensajePerfil");
    let ocupado = false;
    let foto = FotoPerfil.leer(usuario);

    porId("tituloPerfil").textContent = usuario.nombre + " " + usuario.apellido;
    porId("nombrePerfil").textContent = usuario.nombre;
    porId("apellidoPerfil").textContent = usuario.apellido;
    porId("correoPerfil").textContent = usuario.correo;
    porId("rolPerfil").textContent = usuario.rol;

    function mostrarMensaje(texto) {
        mensaje.textContent = texto;
        mensaje.hidden = !texto;
    }

    function actualizarControles() {
        guardarUrl.disabled = guardarArchivo.disabled = url.disabled = archivo.disabled = ocupado;
        quitarFoto.disabled = ocupado || !foto;
    }

    function mostrarFoto() {
        FotoPerfil.pintar(avatar, usuario, foto);
        FotoPerfil.pintar(porId("avatarNavegacion"), usuario, foto);
        actualizarControles();
    }

    async function comprobarCuenta() {
        const actual = await consultarUsuarioActual();
        if (!actual || actual.id !== usuario.id) {
            throw new Error("Tu sesión cambió. Recarga la página antes de modificar la foto.");
        }
    }

    async function guardar(accion) {
        if (ocupado) return;
        ocupado = true;
        actualizarControles();
        mostrarMensaje("Preparando foto...");
        try {
            const nuevaFoto = await accion();
            await comprobarCuenta();
            FotoPerfil.guardar(usuario, nuevaFoto);
            foto = nuevaFoto;
            url.value = "";
            archivo.value = "";
            mostrarMensaje("Foto de perfil guardada en este navegador.");
        } catch (error) {
            mostrarMensaje(error.message || "No se pudo guardar la foto.");
        } finally {
            ocupado = false;
            mostrarFoto();
        }
    }

    porId("formFotoUrl").addEventListener("submit", evento => {
        evento.preventDefault();
        const valor = url.value;
        guardar(() => FotoPerfil.desdeUrl(valor));
    });
    porId("formFotoArchivo").addEventListener("submit", evento => {
        evento.preventDefault();
        const seleccionado = archivo.files[0];
        guardar(() => FotoPerfil.desdeArchivo(seleccionado));
    });
    quitarFoto.addEventListener("click", async () => {
        if (ocupado) return;
        ocupado = true;
        actualizarControles();
        try {
            await comprobarCuenta();
            FotoPerfil.quitar(usuario);
            foto = "";
            mostrarMensaje("Foto de perfil eliminada.");
        } catch (error) { mostrarMensaje(error.message || "No se pudo eliminar la foto."); }
        finally { ocupado = false; mostrarFoto(); }
    });
    mostrarFoto();
})();
