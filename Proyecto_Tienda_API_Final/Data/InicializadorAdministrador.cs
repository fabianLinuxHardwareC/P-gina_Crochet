using System.ComponentModel.DataAnnotations;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Data;

public static class InicializadorAdministrador
{
    public static async Task EjecutarAsync(IServiceProvider servicios)
    {
        var contexto = servicios
            .GetRequiredService<TiendaCrochetDbContext>();

        var passwordHasher = servicios
            .GetRequiredService<IPasswordHasher<UsuarioDto>>();

        // Comprobar si ya existe un administrador.
        bool existe = await contexto.Usuarios
            .AnyAsync(u => u.Rol == "Administrador");

        if (existe)
        {
            Console.WriteLine("Ya existe un administrador.");
            return;
        }

        Console.WriteLine("=== CREAR ADMINISTRADOR ===");

        // Solicitar los datos de la cuenta.
        Console.Write("Nombre: ");
        string nombre = Console.ReadLine()?.Trim() ?? "";

        Console.Write("Apellido: ");
        string apellido = Console.ReadLine()?.Trim() ?? "";

        Console.Write("Correo: ");
        string correo = Console.ReadLine()?.Trim()
            .ToLowerInvariant() ?? "";

        Console.Write("Contrasena: ");
        string contrasena = LeerContrasena();

        Console.Write("Confirmar contrasena: ");
        string confirmacion = LeerContrasena();

        // Validar los datos.
        var dto = new RegistrarUsuarioDto
        {
            Nombre = nombre,
            Apellido = apellido,
            Correo = correo,
            Contrasena = contrasena,
            ConfirmarContrasena = confirmacion
        };

        var errores = new List<ValidationResult>();

        bool valido = Validator.TryValidateObject(
            dto, new ValidationContext(dto), errores, true);

        if (!valido)
        {
            foreach (var error in errores)
            {
                Console.WriteLine(error.ErrorMessage);
            }

            return;
        }

        var administrador = new UsuarioDto(
            0,
            nombre,
            apellido,
            correo,
            "Administrador"
        );

        // Generar el hash de la contrasena.
        string hash = passwordHasher.HashPassword(
            administrador, contrasena);

        try
        {
            // Ejecutar el procedimiento almacenado.
            var resultado = await contexto.Database
                .SqlQuery<int>($@"
                    EXEC dbo.sp_CrearAdministrador
                        @Nombre = {nombre},
                        @Apellido = {apellido},
                        @Correo = {correo},
                        @ContrasenaHash = {hash}")
                .ToListAsync();

            int id = resultado.Single();

            Console.WriteLine("Administrador creado correctamente.");
            Console.WriteLine($"ID generado: {id}");
            Console.WriteLine("Rol: Administrador");
        }
        catch (SqlException ex) when (ex.Number == 50009)
        {
            Console.WriteLine("Ya existe un administrador.");
        }
        catch (SqlException ex) when (
            ex.Number == 2601 || ex.Number == 2627)
        {
            Console.WriteLine(
                "El correo ya existe o ya hay un administrador.");
        }
    }

    // Leer la contrasena sin mostrarla.
    private static string LeerContrasena()
    {
        var contrasena = new StringBuilder();

        while (true)
        {
            var tecla = Console.ReadKey(true);

            if (tecla.Key == ConsoleKey.Enter)
            {
                Console.WriteLine();
                return contrasena.ToString();
            }

            if (tecla.Key == ConsoleKey.Backspace)
            {
                if (contrasena.Length > 0)
                {
                    contrasena.Length--;
                }
            }
            else if (!char.IsControl(tecla.KeyChar))
            {
                contrasena.Append(tecla.KeyChar);
            }
        }
    }
}