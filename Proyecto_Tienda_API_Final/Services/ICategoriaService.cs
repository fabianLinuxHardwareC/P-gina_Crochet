using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

// Contrato del servicio de categorías.
public interface ICategoriaService
{
    Task<List<CategoriaDto>> ConsultarCategoriasAsync();
}