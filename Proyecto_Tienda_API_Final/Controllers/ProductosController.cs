using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Proyecto_Tienda_API_Final.Dtos;
using Proyecto_Tienda_API_Final.Services;

namespace Proyecto_Tienda_API_Final.Controllers;

[ApiController]
[Route("api/productos")]
public class ProductosController : ControllerBase
{
    private readonly IProductoService productoService;

    // Recibir el servicio de productos.
    public ProductosController(IProductoService productoService)
    {
        this.productoService = productoService;
    }

    // Consultar todos los productos.
    [AllowAnonymous]
    [HttpGet]
    public async Task<ActionResult<List<ProductoDto>>> ConsultarProductos()
    {
        var productos = await productoService.ConsultarProductosAsync();

        return Ok(productos);
    }

    // Consultar un producto por su identificador.
    [AllowAnonymous]
    [HttpGet("{id:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductoDto>> ConsultarProductoPorId(int id)
    {
        var producto = await productoService.ConsultarProductoPorIdAsync(id);

        if (producto == null)
        {
            return NotFound();
        }

        return Ok(producto);
    }

    // Registrar un producto.
    [Authorize(Roles = "Administrador")]
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> RegistrarProducto(
        [FromBody] RegistrarProductoDto dto,
        [FromHeader(Name = "X-CSRF-TOKEN")] string? csrfToken)
    {
        try
        {
            int id = await productoService.RegistrarProductoAsync(dto);

            return CreatedAtAction(
                nameof(ConsultarProductoPorId),
                new { id },
                new { id });
        }
        catch (ValidationException ex)
        {
            return Problem(statusCode: 400, title: ex.Message);
        }
        catch (ProductoException ex)
        {
            return ResponderError(ex);
        }
    }

    // Actualizar un producto.
    [Authorize(Roles = "Administrador")]
    [HttpPut("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ActualizarProducto(
        int id,
        [FromBody] ActualizarProductoDto dto,
        [FromHeader(Name = "X-CSRF-TOKEN")] string? csrfToken)
    {
        try
        {
            await productoService.ActualizarProductoAsync(id, dto);

            return NoContent();
        }
        catch (ValidationException ex)
        {
            return Problem(statusCode: 400, title: ex.Message);
        }
        catch (ProductoException ex)
        {
            return ResponderError(ex);
        }
    }

    // Eliminar un producto.
    [Authorize(Roles = "Administrador")]
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> EliminarProducto(
        int id,
        [FromHeader(Name = "X-CSRF-TOKEN")] string? csrfToken)
    {
        try
        {
            await productoService.EliminarProductoAsync(id);

            return NoContent();
        }
        catch (ProductoException ex)
        {
            return ResponderError(ex);
        }
    }

    // Convertir errores de negocio en respuestas HTTP.
    private IActionResult ResponderError(ProductoException ex)
    {
        return ex.Codigo switch
        {
            ErrorProducto.NoEncontrado =>
                Problem(statusCode: 404, title: ex.Message),

            ErrorProducto.CategoriaInexistente =>
                Problem(statusCode: 400, title: ex.Message),

            ErrorProducto.ConPedidos =>
                Problem(statusCode: 409, title: ex.Message),

            _ => Problem(
                statusCode: 500,
                title: "Error inesperado del servidor.")
        };
    }
}