using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Proyecto_Tienda_API_Final.Dtos;
using Proyecto_Tienda_API_Final.Services;

namespace Proyecto_Tienda_API_Final.Controllers;

[ApiController]
[Route("api/usuarios")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class UsuariosController : ControllerBase
{
    private readonly IUsuarioService usuarioService;
    private readonly IAntiforgery antiforgery;

    // Recibir las dependencias.
    public UsuariosController(
        IUsuarioService usuarioService,
        IAntiforgery antiforgery)
    {
        this.usuarioService = usuarioService;
        this.antiforgery = antiforgery;
    }

    // Obtener el token de proteccion CSRF.
    [AllowAnonymous]
    [HttpGet("csrf")]
    public IActionResult ObtenerTokenCsrf()
    {
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);

        return Ok(new
        {
            token = tokens.RequestToken
        });
    }

    // Registrar un nuevo cliente.
    [AllowAnonymous]
    [HttpPost("registro")]
    public async Task<IActionResult> RegistrarUsuario(
        [FromBody] RegistrarUsuarioDto dto,
        [FromHeader(Name = "X-CSRF-TOKEN")] string? csrfToken)
    {
        try
        {
            int id = await usuarioService.RegistrarUsuarioAsync(dto);

            return StatusCode(StatusCodes.Status201Created, new
            {
                id
            });
        }
        catch (CorreoDuplicadoException ex)
        {
            return Problem(
                statusCode: 409,
                title: ex.Message);
        }
        catch (ValidationException ex)
        {
            return Problem(
                statusCode: 400,
                title: ex.Message);
        }
    }

    // Iniciar una sesion.
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<UsuarioDto>> IniciarSesion(
        [FromBody] IniciarSesionDto dto,
        [FromHeader(Name = "X-CSRF-TOKEN")] string? csrfToken)
    {
        var usuario = await usuarioService.IniciarSesionAsync(dto);

        if (usuario == null)
        {
            return Problem(
                statusCode: 401,
                title: "Correo o contrasena incorrectos.");
        }

        // Crear la identidad del usuario.
        var claims = new List<Claim>
        {
            new Claim(
                ClaimTypes.NameIdentifier,
                usuario.Id.ToString()),

            new Claim(
                ClaimTypes.Name,
                usuario.Nombre),

            new Claim(
                ClaimTypes.Email,
                usuario.Correo),

            new Claim(
                ClaimTypes.Role,
                usuario.Rol)
        };

        var identidad = new ClaimsIdentity(
            claims,
            CookieAuthenticationDefaults.AuthenticationScheme);

        var principal = new ClaimsPrincipal(identidad);

        // Crear la cookie de autenticacion.
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            principal,
            new AuthenticationProperties
            {
                IsPersistent = false
            });

        return Ok(usuario);
    }

    // Consultar el usuario autenticado.
    [Authorize(Roles = "Cliente,Administrador")]
    [HttpGet("me")]
    public async Task<ActionResult<UsuarioDto>> ConsultarUsuarioActual()
    {
        var identificador = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(identificador, out int id))
        {
            return Unauthorized();
        }

        var usuario =
            await usuarioService.ConsultarUsuarioPorIdAsync(id);

        if (usuario == null)
        {
            await HttpContext.SignOutAsync(
                CookieAuthenticationDefaults.AuthenticationScheme);

            return Unauthorized();
        }

        return Ok(usuario);
    }

    // Cerrar la sesion.
    [Authorize(Roles = "Cliente,Administrador")]
    [HttpPost("logout")]
    public async Task<IActionResult> CerrarSesion(
        [FromHeader(Name = "X-CSRF-TOKEN")] string? csrfToken)
    {
        await HttpContext.SignOutAsync(
            CookieAuthenticationDefaults.AuthenticationScheme);

        return Ok(new
        {
            mensaje = "Sesion cerrada correctamente."
        });
    }
}