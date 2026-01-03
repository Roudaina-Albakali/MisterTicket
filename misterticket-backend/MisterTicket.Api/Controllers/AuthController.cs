using Microsoft.AspNetCore.Mvc;
using MisterTicket.Api.Dtos;
using MisterTicket.Api.Models;
using MisterTicket.Api.Services;

namespace MisterTicket.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AuthService _authService;

        public AuthController(AuthService authService)
        {
            _authService = authService;
        }

        // POST: api/Auth/register - Inscription d'un nouvel utilisateur
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto request)
        {
            try
            {
                // Vérifier si l'email existe déjà
                var existingUser = await _authService.GetByEmailAsync(request.Email);
                if (existingUser != null)
                {
                    return BadRequest(new { message = "Un utilisateur avec cet email existe déjà" });
                }

                // Créer le nouvel utilisateur
                var user = new User
                {
                    Name = request.Name,
                    Email = request.Email,
                    Role = "Client"   
                };

                // Enregistrer l'utilisateur
                await _authService.RegisterAsync(user, request.Password);

                return Ok(new { message = "Inscription réussie" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Erreur lors de l'inscription", error = ex.Message });
            }
        }

        // POST: api/Auth/login - Connexion d'un utilisateur
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto request)
        {
            // Appeler le service pour authentifier
            var token = await _authService.LoginAsync(request.Email, request.Password);

            // Si le token est null, échec de connexion
            if (token == null)
            {
                return Unauthorized(new { message = "Email ou mot de passe incorrect" });
            }

            // Récupérer les informations de l'utilisateur
            var user = await _authService.GetByEmailAsync(request.Email);

            if (user == null)
            {
                return Unauthorized(new { message = "Utilisateur non trouvé" });
            }

            return Ok(new LoginResponseDto
            {
                Token = token,
                User = new UserDto
                {
                    Id = user.Id,
                    Name = user.Name,
                    Email = user.Email,
                    Role = user.Role
                }
            });
        }
    }
}