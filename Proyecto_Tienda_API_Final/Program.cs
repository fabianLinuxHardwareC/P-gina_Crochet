using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Data;
using Proyecto_Tienda_API_Final.Services;

var builder = WebApplication.CreateBuilder(args);

// Registrar los controladores.
builder.Services.AddControllers();

// Obtener la cadena de conexión.
var conexion = builder.Configuration.GetConnectionString("ConexionSQL");

// Registrar Entity Framework y SQL Server.
builder.Services.AddDbContext<TiendaCrochetDbContext>(options =>
    options.UseSqlServer(conexion));

// Registrar los servicios.
builder.Services.AddScoped<ICategoriaService, CategoriaService>();
builder.Services.AddScoped<IProductoService, ProductoService>();

// Configurar OpenAPI.
builder.Services.AddOpenApi();

var app = builder.Build();

// Prueba temporal de los servicios.
using (var scope = app.Services.CreateScope())
{
    var categoriaService = scope.ServiceProvider
        .GetRequiredService<ICategoriaService>();

    var productoService = scope.ServiceProvider
        .GetRequiredService<IProductoService>();

    var categorias = await categoriaService.ConsultarCategoriasAsync();

    var productos = await productoService.ConsultarProductosAsync();

    Console.WriteLine($"Total de categorias: {categorias.Count}");
    Console.WriteLine($"Total de productos: {productos.Count}");

    if (productos.Count > 0)
    {
        var producto = await productoService
            .ConsultarProductoPorIdAsync(productos[0].Id);

        Console.WriteLine($"Producto consultado: {producto?.Nombre}");
    }

    var inexistente = await productoService
        .ConsultarProductoPorIdAsync(-1);

    Console.WriteLine($"Producto inexistente: {inexistente == null}");
}

// Habilitar OpenAPI y Swagger en desarrollo.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/openapi/v1.json",
            "Crochet Paradise API v1");
    });
}

// Redirigir las solicitudes a HTTPS.
app.UseHttpsRedirection();

// Habilitar la autorización.
app.UseAuthorization();

// Habilitar las rutas de los controladores.
app.MapControllers();

// Iniciar la aplicación.
app.Run();