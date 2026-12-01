using Microsoft.EntityFrameworkCore;

namespace Proyecto_Tienda_API_Final.Dtos;

// Datos de un producto del catálogo.
public record ProductoDto(
    int Id,
    string Nombre,
    string Descripcion,
    [property: Precision(10, 2)] decimal Precio,
    int Stock,
    string Imagen,
    int CategoriaId,
    string Categoria
);