using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Data;

var builder = WebApplication.CreateBuilder(args);

// Registrar los controladores.
builder.Services.AddControllers();

// Obtener la cadena de conexión.
var conexion = builder.Configuration.GetConnectionString("ConexionSQL");

// Registrar Entity Framework y SQL Server.
builder.Services.AddDbContext<TiendaCrochetDbContext>(options =>
    options.UseSqlServer(conexion));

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