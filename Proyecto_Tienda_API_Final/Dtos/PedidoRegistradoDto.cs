using Microsoft.EntityFrameworkCore;

namespace Proyecto_Tienda_API_Final.Dtos;

// Resultado del registro de un pedido.
public record PedidoRegistradoDto(
    int Id,
    [property: Precision(12, 2)] decimal Total
);