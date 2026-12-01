using Microsoft.AspNetCore.Mvc;
using Proyecto_Tienda_API_Final.Dtos;
using Proyecto_Tienda_API_Final.Services;

namespace Proyecto_Tienda_API_Final.Controllers;

[ApiController]
[Route("api/categorias")]
public class CategoriasController : ControllerBase
{
    private readonly ICategoriaService categoriaService;

    // Recibir el servicio de categorías.
    public CategoriasController(ICategoriaService categoriaService)
    {
        this.categoriaService = categoriaService;
    }

    // Consultar todas las categorías.
    [HttpGet]
    public async Task<ActionResult<List<CategoriaDto>>> ConsultarCategorias()
    {
        var categorias = await categoriaService.ConsultarCategoriasAsync();

        return Ok(categorias);
    }
}