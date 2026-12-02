using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Data;
using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

public class UsuarioService : IUsuarioService
{
    private readonly TiendaCrochetDbContext contexto;
    private readonly IPasswordHasher<UsuarioDto> passwordHasher;

    // Recibir las dependencias.
    public UsuarioService(
        TiendaCrochetDbContext contexto,
        IPasswordHasher<UsuarioDto> passwordHasher)
    {
        this.contexto = contexto;
        this.passwordHasher = passwordHasher;
    }

    // Registrar un nuevo cliente.
    public async Task<int> RegistrarUsuarioAsync(RegistrarUsuarioDto dto)
    {
        Validator.ValidateObject(
            dto, new ValidationContext(dto), true);

        var usuario = new UsuarioDto(
            0,
            dto.Nombre.Trim(),
            dto.Apellido.Trim(),
            dto.Correo.Trim().ToLowerInvariant(),
            "Cliente"
        );

        // Generar el hash de la contrasena.
        string hash = passwordHasher.HashPassword(
            usuario, dto.Contrasena);

        try
        {
            var resultado = await contexto.Database
                .SqlQuery<int>($@"
                    EXEC dbo.sp_RegistrarUsuario
                        @Nombre = {usuario.Nombre},
                        @Apellido = {usuario.Apellido},
                        @Correo = {usuario.Correo},
                        @ContrasenaHash = {hash}")
                .ToListAsync();

            return resultado.Single();
        }
        catch (SqlException ex) when (
            ex.Number == 50003 ||
            ((ex.Number == 2601 || ex.Number == 2627) &&
            ex.Message.Contains(
                "UQ_Usuarios_Correo",
                StringComparison.OrdinalIgnoreCase)))
        {
            throw new CorreoDuplicadoException(ex);
        }
    }

    // Verificar las credenciales del usuario.
    public async Task<UsuarioDto?> IniciarSesionAsync(
        IniciarSesionDto dto)
    {
        Validator.ValidateObject(
            dto, new ValidationContext(dto), true);

        var usuarios = await contexto.Database
            .SqlQuery<UsuarioCredencialesDto>($@"
                EXEC dbo.sp_ConsultarUsuarioPorCorreo
                    @Correo = {dto.Correo}")
            .ToListAsync();

        var credenciales = usuarios.FirstOrDefault();

        if (credenciales == null)
        {
            return null;
        }

        var usuario = new UsuarioDto(
            credenciales.Id,
            credenciales.Nombre,
            credenciales.Apellido,
            credenciales.Correo,
            credenciales.Rol
        );

        // Verificar la contrasena con el hash.
        var resultado = passwordHasher.VerifyHashedPassword(
            usuario,
            credenciales.ContrasenaHash,
            dto.Contrasena);

        if (resultado == PasswordVerificationResult.Failed)
        {
            return null;
        }

        return usuario;
    }

    // Consultar los datos de un usuario.
    public async Task<UsuarioDto?> ConsultarUsuarioPorIdAsync(int id)
    {
        var usuarios = await contexto.Database
            .SqlQuery<UsuarioDto>(
                $"EXEC dbo.sp_ConsultarUsuarioPorId @Id = {id}")
            .ToListAsync();

        return usuarios.FirstOrDefault();
    }
}