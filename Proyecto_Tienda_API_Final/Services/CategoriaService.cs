using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Data;
using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

public class CategoriaService : ICategoriaService
{
    private readonly TiendaCrochetDbContext contexto;

    // Recibir el contexto de la base de datos.
    public CategoriaService(TiendaCrochetDbContext contexto)
    {
        this.contexto = contexto;
    }

    // Consultar todas las categorías.
    public async Task<List<CategoriaDto>> ConsultarCategoriasAsync()
    {
        return await contexto.Database
            .SqlQuery<CategoriaDto>($"EXEC dbo.sp_ConsultarCategorias")
            .ToListAsync();
    }
}