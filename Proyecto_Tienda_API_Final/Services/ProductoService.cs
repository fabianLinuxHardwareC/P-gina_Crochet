using System.ComponentModel.DataAnnotations;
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

    // Registrar un nuevo producto.
    public async Task<int> RegistrarProductoAsync(RegistrarProductoDto dto)
    {
        ValidarDatos(dto, dto.Precio);

        var resultado = await contexto.Database
            .SqlQuery<int>($@"
                EXEC dbo.sp_RegistrarProducto
                    @Nombre = {dto.Nombre},
                    @Descripcion = {dto.Descripcion},
                    @Precio = {dto.Precio},
                    @Stock = {dto.Stock},
                    @Imagen = {dto.Imagen},
                    @CategoriaId = {dto.CategoriaId}")
            .ToListAsync();

        return resultado.Single();
    }

    // Actualizar un producto existente.
    public async Task ActualizarProductoAsync(
        int id, ActualizarProductoDto dto)
    {
        ValidarDatos(dto, dto.Precio);

        await contexto.Database.ExecuteSqlInterpolatedAsync($@"
            EXEC dbo.sp_ActualizarProducto
                @Id = {id},
                @Nombre = {dto.Nombre},
                @Descripcion = {dto.Descripcion},
                @Precio = {dto.Precio},
                @Stock = {dto.Stock},
                @Imagen = {dto.Imagen},
                @CategoriaId = {dto.CategoriaId}");
    }

    // Eliminar un producto.
    public async Task EliminarProductoAsync(int id)
    {
        await contexto.Database.ExecuteSqlInterpolatedAsync(
            $"EXEC dbo.sp_EliminarProducto @Id = {id}");
    }

    // Validar los datos del producto.
    private static void ValidarDatos(object dto, decimal precio)
    {
        Validator.ValidateObject(
            dto, new ValidationContext(dto), true);

        if (precio != decimal.Round(precio, 2))
        {
            throw new ValidationException(
                "El precio no puede tener mas de dos decimales.");
        }
    }
}