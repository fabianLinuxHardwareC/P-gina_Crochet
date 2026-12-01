using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Data;
using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

public class ProductoService : IProductoService
{
    private readonly TiendaCrochetDbContext contexto;

    // Recibir el contexto de la base de datos.
    public ProductoService(TiendaCrochetDbContext contexto)
    {
        this.contexto = contexto;
    }

    // Consultar todos los productos.
    public async Task<List<ProductoDto>> ConsultarProductosAsync()
    {
        return await contexto.Database
            .SqlQuery<ProductoDto>($"EXEC dbo.sp_ConsultarProductos")
            .ToListAsync();
    }

    // Consultar un producto por su identificador.
    public async Task<ProductoDto?> ConsultarProductoPorIdAsync(int id)
    {
        var productos = await contexto.Database
            .SqlQuery<ProductoDto>(
                $"EXEC dbo.sp_ConsultarProductoPorId @Id = {id}")
            .ToListAsync();

        return productos.FirstOrDefault();
    }
}