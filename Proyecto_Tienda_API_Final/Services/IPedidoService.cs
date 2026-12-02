using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

// Contrato del servicio de pedidos.
public interface IPedidoService
{
    Task<PedidoRegistradoDto> RegistrarPedidoAsync(
        int usuarioId, RegistrarPedidoDto dto);

    Task<List<PedidoDto>> ConsultarPedidosAsync();

    Task<PedidoConDetallesDto> ConsultarDetallePedidoAsync(int id);
}