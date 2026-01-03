using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;
using System.IO;

namespace MisterTicket.Api.Data
{
 
    public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
    {
        public AppDbContext CreateDbContext(string[] args)
        {
            // On crée une configuration pour lire le fichier appsettings.json
            var configuration = new ConfigurationBuilder()
                .SetBasePath(Directory.GetCurrentDirectory())   // chemin du projet
                .AddJsonFile("appsettings.json")                 // on charge le fichier
                .Build();

            // On récupère la chaîne de connexion nommée "DefaultConnection"
            var connectionString = configuration.GetConnectionString("DefaultConnection");

            // On prépare les options pour le DbContext (ici SQL Server)
            var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
            optionsBuilder.UseSqlServer(connectionString);

            // On retourne une instance du contexte
            return new AppDbContext(optionsBuilder.Options);
        }
    }
}
