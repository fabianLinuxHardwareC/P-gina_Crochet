using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Proyecto_Tienda_API_Final.Dtos;
using Proyecto_Tienda_API_Final.Services;

namespace Proyecto_Tienda_API_Final.Controllers;

[ApiController]
[Route("api/pedidos")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class PedidosController : ControllerBase
{
    private readonly IPedidoService pedidoService;

    // Recibir el servicio de pedidos.
    public PedidosController(IPedidoService pedidoService)
    {
        this.pedidoService = pedidoService;
    }

    // Registrar una compra.
    [Authorize(Roles = "Cliente")]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<PedidoRegistradoDto>> RegistrarPedido(
        [FromBody] RegistrarPedidoDto dto,
        [FromHeader(Name = "X-CSRF-TOKEN")] string? csrfToken)
    {
        // Obtener el cliente autenticado.
        var identificador = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(identificador, out int usuarioId)
            || usuarioId <= 0)
        {
            return Unauthorized();
        }

        try
        {
            var pedido = await pedidoService
                .RegistrarPedidoAsync(usuarioId, dto);

            return StatusCode(
                StatusCodes.Status201Created, pedido);
        }
        catch (ValidationException ex)
        {
            return Problem(
                statusCode: 400,
                title: ex.Message);
        }
        catch (PedidoException ex)
        {
            return ResponderError(ex);
        }
    }

    // Consultar todos los pedidos.
    [Authorize(Roles = "Administrador")]
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<List<PedidoDto>>> ConsultarPedidos()
    {
        var pedidos = await pedidoService.ConsultarPedidosAsync();

        return Ok(pedidos);
    }

    // Consultar un pedido con sus detalles.
    [Authorize(Roles = "Administrador")]
    [HttpGet("{id:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PedidoConDetallesDto>>
        ConsultarDetallePedido(int id)
    {
        try
        {
            var pedido = await pedidoService
                .ConsultarDetallePedidoAsync(id);

            return Ok(pedido);
        }
        catch (PedidoException ex)
        {
            return ResponderError(ex);
        }
    }

    // Convertir errores en respuestas HTTP.
    private ObjectResult ResponderError(PedidoException ex)
    {
        return ex.Codigo switch
        {
            ErrorPedido.NoEncontrado =>
                Problem(statusCode: 404, title: ex.Message),

            ErrorPedido.DatosInvalidos =>
                Problem(statusCode: 400, title: ex.Message),

            ErrorPedido.UsuarioNoPermitido =>
                Problem(statusCode: 403, title: ex.Message),

            ErrorPedido.CarritoDesactualizado =>
                Problem(statusCode: 409, title: ex.Message),

            ErrorPedido.SolicitudDuplicada =>
                Problem(statusCode: 409, title: ex.Message),

            _ => Problem(
                statusCode: 500,
                title: "Error inesperado del servidor.")
        };
    }
}