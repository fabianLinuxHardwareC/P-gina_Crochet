using Microsoft.EntityFrameworkCore;

namespace Proyecto_Tienda_API_Final.Dtos;

// Informacion general de un pedido.
public record PedidoDto(
    int Id,
    int UsuarioId,
    DateTime Fecha,
    [property: Precision(12, 2)] decimal Total,
    string NombreCliente,
    string Correo
);