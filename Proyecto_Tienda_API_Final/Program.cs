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

// Prueba temporal de conexión.
using (var scope = app.Services.CreateScope())
{
    var contexto = scope.ServiceProvider
        .GetRequiredService<TiendaCrochetDbContext>();

    if (contexto.Database.CanConnect())
    {
        Console.WriteLine("Conexion exitosa a SQL Server.");
    }
    else
    {
        Console.WriteLine("Error al conectar con SQL Server.");
    }
}

// Habilitar OpenAPI en desarrollo.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Redirigir las solicitudes a HTTPS.
app.UseHttpsRedirection();

// Habilitar la autorización.
app.UseAuthorization();

// Habilitar las rutas de los controladores.
app.MapControllers();

// Iniciar la aplicación.
app.Run();