var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

app.UseHttpsRedirection();

// Habilitar la página principal
app.UseDefaultFiles();

// Habilitar archivos HTML, CSS, JS e imágenes
app.UseStaticFiles();

app.Run();