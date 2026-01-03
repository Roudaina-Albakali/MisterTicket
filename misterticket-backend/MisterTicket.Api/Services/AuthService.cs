using System.Security.Cryptography;
using System.Text;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;
using MisterTicket.Api.Data;
using MisterTicket.Api.Models;
using Microsoft.Extensions.Configuration;
using Microsoft.EntityFrameworkCore;

namespace MisterTicket.Api.Services
{
    public class AuthService
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _configuration;

       
        public AuthService(AppDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        // Méthode pour enregistrer un utilisateur 
        public async Task RegisterAsync(User user, string password)
        {
            // On hash le mot de passe avant de le sauver
            user.PasswordHash = HashPassword(password);

            // On ajoute l'utilisateur
            await _context.Users.AddAsync(user);

            // On sauvegarde en DB 
            await _context.SaveChangesAsync();
        }

        // Méthode pour récupérer un user par email (ASYNC)
        public async Task<User?> GetByEmailAsync(string email)
        {
            
            return await _context.Users
                .FirstOrDefaultAsync(u => u.Email == email);
        }

        // Méthode Login : renvoie un token JWT ou null si échec 
        public async Task<string?> LoginAsync(string email, string password)
        {
            // On cherche l'utilisateur
            var user = await GetByEmailAsync(email);

            // Si pas trouvé on retourne null
            if (user == null)
            {
                return null;
            }

            // On hash le mot de passe entré pour comparer
            var hash = HashPassword(password);

            // Si les hash ne correspondent pas on retourne null
            if (user.PasswordHash != hash)
            {
                return null;
            }

            // Si tout est OK, on génère un token JWT
            var token = GenerateJwtToken(user);
            return token;
        }

        // Méthode privée pour hasher le mot de passe
        private string HashPassword(string password)
        {
            using (var sha = SHA256.Create())
            {
                var bytes = Encoding.UTF8.GetBytes(password);
                var hashBytes = sha.ComputeHash(bytes);
                return Convert.ToBase64String(hashBytes);
            }
        }

        // Méthode privée pour générer un JWT
        private string GenerateJwtToken(User user)
        {
            // Je récupère la clé secrète et les infos du JWT depuis appsettings.json
            var key = _configuration["Jwt:Key"];
            var issuer = _configuration["Jwt:Issuer"];
            var audience = _configuration["Jwt:Audience"];

            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            // Ce sont les infos qui permettront de savoir qui est connecté et son rôle
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role)
            };

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                expires: DateTime.UtcNow.AddHours(2),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}