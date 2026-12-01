// Revela contenido al entrar en pantalla, incluso tarjetas creadas desde el JSON.
(() => {
    const principal = document.querySelector("main");
    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!principal || !("IntersectionObserver" in window) || preferencia.matches) return;
    const selector = ".pagina-inicio .bienvenida, .pagina-inicio .categorias > h2, .pagina-inicio .tarjeta-categoria, .pagina-inicio .artesanias-home, .pagina-inicio .crecimiento-profesional > .panel, .pagina-inicio main > .aviso, #productos > .tarjeta-producto, .pagina-nosotros main > section, .pagina-nosotros main > .dos-columnas";
    function revelar(elemento) {
        elemento.classList.remove("revelar-pendiente");
        elemento.classList.add("revelar-visible");
        observador.unobserve(elemento);
    }
    const observador = new IntersectionObserver(entradas => {
        entradas.forEach(entrada => { if (entrada.isIntersecting) revelar(entrada.target); });
    }, { threshold: 0, rootMargin: "0px 0px 24px 0px" });
    const registrados = new WeakSet();
    function registrar() {
        document.querySelectorAll(selector).forEach(elemento => {
            if (registrados.has(elemento)) return;
            registrados.add(elemento);
            if (preferencia.matches) return;
            // No ocultar lo que ya está a la vista cuando se carga la página.
            if (elemento.getBoundingClientRect().top <= window.innerHeight) return;
            elemento.classList.add("revelar-pendiente");
            observador.observe(elemento);
        });
    }
    registrar();
    new MutationObserver(registrar).observe(principal, { childList: true, subtree: true });
    principal.addEventListener("focusin", evento => {
        const elemento = evento.target.closest(".revelar-pendiente");
        if (elemento) revelar(elemento);
    });
    preferencia.addEventListener("change", () => {
        if (preferencia.matches) {
            document.querySelectorAll(".revelar-pendiente").forEach(revelar);
        }
    });
})();
