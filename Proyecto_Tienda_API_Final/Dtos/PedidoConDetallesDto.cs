namespace Proyecto_Tienda_API_Final.Dtos;

// Pedido completo con sus articulos.
public record PedidoConDetallesDto(
    PedidoDto Pedido,
    List<DetallePedidoDto> Detalles
);