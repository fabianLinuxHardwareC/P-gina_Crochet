using System;
using System.Collections.Generic;

namespace Proyecto_Tienda_API_Final.Models;

public partial class Pedido
{
    public int Id { get; set; }

    public int UsuarioId { get; set; }

    public DateTime Fecha { get; set; }

    public decimal Total { get; set; }

    public Guid SolicitudId { get; set; }

    public virtual ICollection<DetallesPedido> DetallesPedidos { get; set; } = new List<DetallesPedido>();

    public virtual Usuario Usuario { get; set; } = null!;
}
