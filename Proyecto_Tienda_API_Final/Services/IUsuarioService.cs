using Proyecto_Tienda_API_Final.Dtos;

namespace Proyecto_Tienda_API_Final.Services;

// Contrato del servicio de usuarios.
public interface IUsuarioService
{
    Task<int> RegistrarUsuarioAsync(RegistrarUsuarioDto dto);

    Task<UsuarioDto?> IniciarSesionAsync(IniciarSesionDto dto);

    Task<UsuarioDto?> ConsultarUsuarioPorIdAsync(int id);
}