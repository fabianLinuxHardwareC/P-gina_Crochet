using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

// Contrato del servicio de productos.
public interface IProductoService
{
    Task<List<ProductoDto>> ConsultarProductosAsync();

    Task<ProductoDto?> ConsultarProductoPorIdAsync(int id);
}