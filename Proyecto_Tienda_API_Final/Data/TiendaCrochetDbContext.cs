using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Proyecto_Tienda_API_Final.Models;

namespace Proyecto_Tienda_API_Final.Data;

public partial class TiendaCrochetDbContext : DbContext
{
    public TiendaCrochetDbContext(DbContextOptions<TiendaCrochetDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Categoria> Categorias { get; set; }

    public virtual DbSet<DetallesPedido> DetallesPedidos { get; set; }

    public virtual DbSet<Pedido> Pedidos { get; set; }

    public virtual DbSet<Producto> Productos { get; set; }

    public virtual DbSet<Usuario> Usuarios { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Categoria>(entity =>
        {
            entity.HasIndex(e => e.Nombre, "UQ_Categorias_Nombre").IsUnique();

            entity.Property(e => e.Nombre).HasMaxLength(100);
        });

        modelBuilder.Entity<DetallesPedido>(entity =>
        {
            entity.ToTable("DetallesPedido");

            entity.HasIndex(e => e.ProductoId, "IX_DetallesPedido_ProductoId");

            entity.HasIndex(e => new { e.PedidoId, e.ProductoId }, "UQ_DetallesPedido_Producto").IsUnique();

            entity.Property(e => e.PrecioUnitario).HasColumnType("decimal(10, 2)");

            entity.HasOne(d => d.Pedido).WithMany(p => p.DetallesPedidos)
                .HasForeignKey(d => d.PedidoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_DetallesPedido_Pedidos");

            entity.HasOne(d => d.Producto).WithMany(p => p.DetallesPedidos)
                .HasForeignKey(d => d.ProductoId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_DetallesPedido_Productos");
        });

        modelBuilder.Entity<Pedido>(entity =>
        {
            entity.HasIndex(e => new { e.UsuarioId, e.SolicitudId }, "UQ_Pedidos_Solicitud").IsUnique();

            entity.Property(e => e.Fecha).HasDefaultValueSql("(sysutcdatetime())");
            entity.Property(e => e.Total).HasColumnType("decimal(12, 2)");

            entity.HasOne(d => d.Usuario).WithMany(p => p.Pedidos)
                .HasForeignKey(d => d.UsuarioId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Pedidos_Usuarios");
        });

        modelBuilder.Entity<Producto>(entity =>
        {
            entity.HasIndex(e => e.CategoriaId, "IX_Productos_CategoriaId");

            entity.Property(e => e.Descripcion).HasMaxLength(500);
            entity.Property(e => e.Imagen).HasMaxLength(1000);
            entity.Property(e => e.Nombre).HasMaxLength(150);
            entity.Property(e => e.Precio).HasColumnType("decimal(10, 2)");

            entity.HasOne(d => d.Categoria).WithMany(p => p.Productos)
                .HasForeignKey(d => d.CategoriaId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Productos_Categorias");
        });

        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasIndex(e => e.Correo, "UQ_Usuarios_Correo").IsUnique();

            entity.HasIndex(e => e.Rol, "UX_Usuarios_Administrador")
                .IsUnique()
                .HasFilter("([Rol]=N'Administrador')");

            entity.Property(e => e.Apellido).HasMaxLength(100);
            entity.Property(e => e.ContrasenaHash).HasMaxLength(500);
            entity.Property(e => e.Correo).HasMaxLength(150);
            entity.Property(e => e.Nombre).HasMaxLength(100);
            entity.Property(e => e.Rol)
                .HasMaxLength(20)
                .HasDefaultValue("Cliente");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
