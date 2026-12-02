using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Data;
using Proyecto_Tienda_API_Final.Services;
using Proyecto_Tienda_API_Final.Dtos;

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
builder.Services.AddScoped<IUsuarioService, UsuarioService>();

// Registrar el generador de hash.
builder.Services.AddScoped<
    IPasswordHasher<UsuarioDto>,
    PasswordHasher<UsuarioDto>>();

// Configurar OpenAPI.
builder.Services.AddOpenApi();

var app = builder.Build();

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