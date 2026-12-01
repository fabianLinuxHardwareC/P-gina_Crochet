using System;
using System.Collections.Generic;

namespace Proyecto_Tienda_API_Final.Models;

public partial class Categoria
{
    public int Id { get; set; }

    public string Nombre { get; set; } = null!;

    public virtual ICollection<Producto> Productos { get; set; } = new List<Producto>();
}
