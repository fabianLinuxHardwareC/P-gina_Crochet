using Microsoft.EntityFrameworkCore;

namespace Proyecto_Tienda_API_Final.Dtos;

// Detalle de un producto comprado.
public record DetallePedidoDto(
    int Id,
    int PedidoId,
    int ProductoId,
    string NombreProducto,
    int Cantidad,
    [property: Precision(10, 2)] decimal PrecioUnitario,
    decimal Subtotal
);