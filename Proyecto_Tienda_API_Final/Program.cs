using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Data;
using Proyecto_Tienda_API_Final.Services;
using Proyecto_Tienda_API_Final.Dtos;

// Identificar el comando de creacion del administrador.
bool crearAdministrador = args.Contains("--crear-admin");

var builder = WebApplication.CreateBuilder(
    args.Where(a => a != "--crear-admin").ToArray());

// Registrar controladores y proteccion CSRF.
builder.Services.AddControllersWithViews(options =>
{
    options.Filters.Add(new AutoValidateAntiforgeryTokenAttribute());
});

// Obtener la cadena de conexion.
var conexion = builder.Configuration.GetConnectionString("ConexionSQL");

// Registrar Entity Framework.
builder.Services.AddDbContext<TiendaCrochetDbContext>(options =>
    options.UseSqlServer(conexion));

// Registrar los servicios.
builder.Services.AddScoped<ICategoriaService, CategoriaService>();
builder.Services.AddScoped<IProductoService, ProductoService>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddScoped<IPedidoService, PedidoService>();

// Registrar el generador de hash.
builder.Services.AddScoped<
    IPasswordHasher<UsuarioDto>,
    PasswordHasher<UsuarioDto>>();

// Configurar CORS para el Frontend.
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendCrochet", policy =>
    {
        policy.WithOrigins("https://localhost:7191")
              .WithMethods("GET", "POST", "PUT", "DELETE")
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

// Configurar autenticacion mediante cookies.
builder.Services.AddAuthentication(
    CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "CrochetParadise.Sesion";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Strict;

        options.ExpireTimeSpan = TimeSpan.FromHours(2);
        options.SlidingExpiration = false;
    });

// Registrar la autorizacion.
builder.Services.AddAuthorization();

// Configurar la proteccion CSRF.
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";

    options.Cookie.Name = "CrochetParadise.Csrf";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Strict;
});

// Configurar las respuestas de error.
builder.Services.AddProblemDetails();

// Configurar OpenAPI.
builder.Services.AddOpenApi();

var app = builder.Build();

// Crear el administrador desde la terminal.
if (crearAdministrador)
{
    if (!app.Environment.IsDevelopment())
    {
        Console.WriteLine(
            "Este comando solo se permite en desarrollo.");

        return;
    }

    using var scope = app.Services.CreateScope();

    await InicializadorAdministrador.EjecutarAsync(
        scope.ServiceProvider);

    return;
}

// Controlar errores inesperados.
app.UseExceptionHandler();

// Redirigir las solicitudes a HTTPS.
app.UseHttpsRedirection();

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

// Habilitar el enrutamiento.
app.UseRouting();

// Permitir la comunicacion con el Frontend.
if (app.Environment.IsDevelopment())
{
    app.UseCors("FrontendCrochet");
}

// Habilitar autenticacion y autorizacion.
app.UseAuthentication();
app.UseAuthorization();

// Habilitar las rutas de los controladores.
app.MapControllers();

// Iniciar la aplicacion.
app.Run();