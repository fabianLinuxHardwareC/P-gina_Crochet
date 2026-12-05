// Registro, acceso y navegación según la sesión real de la API.
const sesionPreparada = (() => {
    const formRegistro = document.getElementById("formRegistro");
    const formLogin = document.getElementById("formLogin");
    const formulario = formRegistro || formLogin;
    const boton = formulario?.querySelector('button[type="submit"]');
    const principal = document.querySelector("main");
    const rolRequerido = principal?.dataset.rolRequerido;
    const requiereSesion = Boolean(rolRequerido || principal?.hasAttribute("data-requiere-sesion"));
    const paginaAdmin = document.body.classList.contains("administracion");
    const prefijo = paginaAdmin ? "../" : "";
    const paginaAcceso = document.body.hasAttribute("data-pagina-acceso");
    const navegacion = document.querySelector("header nav");
    const estadoSesion = document.getElementById("estadoSesion");

    function mostrarMensaje(texto) {
        const mensaje = document.getElementById("mensaje");
        if (mensaje) {
            mensaje.textContent = texto;
            mensaje.hidden = !texto;
        }
    }

    function mostrarErrorSesion(texto) {
        let aviso = estadoSesion || document.getElementById("avisoSesion");
        if (!aviso) {
            aviso = document.createElement("p");
            aviso.id = "avisoSesion";
            aviso.className = "aviso";
            aviso.setAttribute("role", "status");
            document.querySelector("body > header").after(aviso);
        }
        aviso.textContent = texto;
        aviso.hidden = false;
    }

    function describirError(error, registro = false) {
        if (registro && error.status === 409 && error.ruta === "/usuarios/registro") {
            return "Ya existe una cuenta con ese correo electrónico.";
        }
        if (error.status === 401 && error.ruta === "/usuarios/login") {
            return "Correo o contraseña incorrectos.";
        }
        if (error.status === 400) {
            const mensajes = Object.values(error.errors || {}).flat()
                .filter(texto => typeof texto === "string");
            if (mensajes.length) return mensajes.join(" ");
            return "No se pudo validar la solicitud. Revisa los datos y vuelve a intentarlo.";
        }
        if (error.status === 401 || error.status === 403) {
            return "No tienes una sesión válida o permiso para esta operación.";
        }
        return "No se pudo completar la solicitud. Verifica que la API esté ejecutándose e inténtalo de nuevo.";
    }

    function irSegunRol(usuario) {
        const destino = usuario.rol === "Administrador"
            ? "admin/productos.html" : "index.html";
        window.location.replace(prefijo + destino);
    }

    async function cerrarSesion(evento) {
        const control = evento.currentTarget;
        if (control.disabled) return;
        control.disabled = true;
        try {
            await enviarApi("/usuarios/logout", "POST");
            // La siguiente escritura solicitará un token de la identidad nueva.
            window.location.replace(prefijo + "index.html");
        } catch (error) {
            if (error.status === 401 && error.ruta === "/usuarios/logout") {
                window.location.replace(prefijo + "index.html");
                return;
            }
            mostrarErrorSesion("No se pudo cerrar la sesión. " + describirError(error));
            control.disabled = false;
        }
    }

    function actualizarNavegacion(usuario) {
        const acceso = navegacion?.querySelector('a[href="registrarse.html"]');
        let salir = document.getElementById("cerrarSesion");
        if (usuario && acceso) {
            const item = acceso.closest("li");
            salir = document.createElement("button");
            salir.type = "button";
            salir.id = "cerrarSesion";
            salir.textContent = "Cerrar sesión";
            acceso.replaceWith(salir);
            if (usuario.rol === "Administrador") {
                const admin = document.createElement("li");
                const enlace = document.createElement("a");
                enlace.href = "admin/productos.html";
                enlace.textContent = "Administración";
                admin.append(enlace);
                item.before(admin);
            }
        }
        if (usuario && salir) {
            salir.addEventListener("click", cerrarSesion);
            const itemPerfil = document.createElement("li");
            const enlacePerfil = document.createElement("a");
            enlacePerfil.href = prefijo + "perfil.html";
            enlacePerfil.className = "enlace-perfil";
            if (principal?.hasAttribute("data-requiere-sesion")) {
                enlacePerfil.setAttribute("aria-current", "page");
            }
            const avatar = document.createElement("span");
            avatar.id = "avatarNavegacion";
            avatar.className = "avatar-navegacion";
            avatar.setAttribute("aria-hidden", "true");
            FotoPerfil.pintar(avatar, usuario, FotoPerfil.leer(usuario));
            enlacePerfil.append(avatar, document.createTextNode("Mi perfil"));
            itemPerfil.append(enlacePerfil);
            salir.closest("li").before(itemPerfil);
        }
    }

    async function registrar(evento) {
        evento.preventDefault();
        if (boton.disabled || !formRegistro.reportValidity()) return;
        const datos = {
            nombre: formRegistro.elements.nombre.value.trim(),
            apellido: formRegistro.elements.apellido.value.trim(),
            correo: formRegistro.elements.correo.value.trim(),
            contrasena: formRegistro.elements.contrasena.value,
            confirmarContrasena: formRegistro.elements.confirmarContrasena.value
        };
        if (!datos.nombre || !datos.apellido) {
            mostrarMensaje("Escribe tu nombre y apellido.");
            return;
        }
        if (datos.contrasena !== datos.confirmarContrasena) {
            mostrarMensaje("Las contraseñas no coinciden.");
            return;
        }
        boton.disabled = true;
        mostrarMensaje("Creando cuenta...");
        try {
            await enviarApi("/usuarios/registro", "POST", datos);
            formRegistro.reset();
            window.location.replace("iniciar-sesion.html?registro=correcto");
        } catch (error) {
            mostrarMensaje(describirError(error, true));
            boton.disabled = false;
        }
    }

    async function iniciarSesion(evento) {
        evento.preventDefault();
        if (boton.disabled || !formLogin.reportValidity()) return;
        const datos = {
            correo: formLogin.elements.correo.value.trim(),
            contrasena: formLogin.elements.contrasena.value
        };
        boton.disabled = true;
        mostrarMensaje("Iniciando sesión...");
        try {
            await enviarApi("/usuarios/login", "POST", datos);
        } catch (error) {
            mostrarMensaje(describirError(error));
            boton.disabled = false;
            return;
        }
        formLogin.reset();
        try {
            // No se utiliza el rol de la respuesta de login para decidir el acceso.
            const usuario = await consultarUsuarioActual();
            if (!usuario) throw new Error("Sesión no confirmada.");
            irSegunRol(usuario);
        } catch {
            mostrarMensaje("No se pudo comprobar la sesión. Recarga la página para verificarla.");
            boton.disabled = false;
        }
    }

    async function prepararSesion() {
        if (formRegistro) formRegistro.addEventListener("submit", registrar);
        if (formLogin) formLogin.addEventListener("submit", iniciarSesion);
        try {
            const usuario = await consultarUsuarioActual();
            if (requiereSesion) {
                if (!usuario) {
                    window.location.replace(prefijo + "iniciar-sesion.html");
                    return;
                }
                if (rolRequerido && usuario.rol !== rolRequerido) {
                    irSegunRol(usuario);
                    return;
                }
            }
            if (paginaAcceso && usuario) {
                irSegunRol(usuario);
                return;
            }
            actualizarNavegacion(usuario);
            if (requiereSesion) {
                estadoSesion.hidden = true;
                navegacion.hidden = false;
                principal.hidden = false;
            }
            if (boton) boton.disabled = false;
            if (formLogin && new URLSearchParams(window.location.search).get("registro") === "correcto") {
                mostrarMensaje("Cuenta creada correctamente. Ya puedes iniciar sesión.");
            }
            return usuario;
        } catch (error) {
            // Sin verificación no se muestra el contenido de las páginas restringidas.
            if (requiereSesion) {
                mostrarErrorSesion("No se pudo verificar la sesión. Recarga la página o vuelve al inicio.");
            } else if (formulario) {
                mostrarMensaje(describirError(error));
                boton.disabled = false;
            } else if (paginaAcceso) {
                mostrarErrorSesion("No se pudo verificar la sesión. Comprueba que la API esté disponible.");
            }
        }
    }

    // Al volver con Atrás, comprobar de nuevo una página restaurada de la memoria del navegador.
    window.addEventListener("pageshow", evento => {
        if (evento.persisted) {
            if (requiereSesion) {
                principal.hidden = true;
                navegacion.hidden = true;
            }
            window.location.reload();
        }
    });
    return prepararSesion();
})();
