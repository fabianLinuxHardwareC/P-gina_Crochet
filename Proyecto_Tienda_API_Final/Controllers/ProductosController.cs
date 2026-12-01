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
    [HttpGet]
    public async Task<ActionResult<List<ProductoDto>>> ConsultarProductos()
    {
        var productos = await productoService.ConsultarProductosAsync();

        return Ok(productos);
    }

    // Consultar un producto por su identificador.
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
}