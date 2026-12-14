
using Bookings.Entities.Dtos;
using Bookings.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace Bookings.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AppointmentController : ControllerBase
    {
        private readonly AppointmentService _appointmentService;

        public AppointmentController(AppointmentService appointmentService)
        {
            _appointmentService = appointmentService;
        }

        // GET: api/appointment/{businessId}
        [HttpGet("{businessId:guid}")]
        public async Task<ActionResult<List<AppointmentResponseDto>>> GetAppointments(Guid businessId)
        {
            try
            {
                var appointments = await _appointmentService.GetAppointments(businessId);

                return Ok(appointments);
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }


        // POST: api/appointment/{businessId}
        [HttpPost]
        public async Task<ActionResult<AppointmentResponseDto>> CreateAppointment([FromBody] AppointmentDto appointment)
        {
            try
            {
                var createdAppointment = await _appointmentService.CreateAppointment(appointment);

                return CreatedAtAction(
                    nameof(GetAppointment),
                    new
                    {
                        businessId = appointment.BusinessId,
                        appointmentId = createdAppointment.Id
                    },
                    createdAppointment);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        // PATCH: api/appointment/{businessId}/{appointmentId}/confirm
        [HttpPatch("{businessId:guid}/{appointmentId:int}/confirm")]
        public async Task<ActionResult<AppointmentResponseDto>> ConfirmAppointment(Guid businessId,int appointmentId)
        {
            try
            {
                var confirmedAppointment = await _appointmentService.ConfirmAppointment(businessId, appointmentId);

                return Ok(confirmedAppointment);
            }
            catch (InvalidOperationException ex)
            {
                if (ex.Message == "Appointment not found.")
                    return NotFound(new { message = ex.Message });

                return Conflict(new { message = ex.Message });
            }
        }


        // GET: api/appointment/{businessId}/{appointmentId}
        [HttpGet("{businessId:guid}/{appointmentId:int}")]
        public async Task<ActionResult<AppointmentResponseDto>> GetAppointment(Guid businessId, int appointmentId)
        {
            try
            {
                var appointments = await _appointmentService
                    .GetAppointments(businessId);

                var appointment = appointments
                    .FirstOrDefault(a => a.Id == appointmentId);

                if (appointment == null)
                    return NotFound(new { message = "Appointment not found." });

                return Ok(appointment);
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { message = ex.Message });
            }
        }





        // PUT: api/appointment/{businessId}/{appointmentId}
        [HttpPut("{businessId:guid}/{appointmentId:int}")]
        public async Task<ActionResult<AppointmentResponseDto>> UpdateAppointment([FromBody] UpdateAppointmentDto appointment)
        {
            try
            {
                var updatedAppointment = await _appointmentService.UpdateAppointment(appointment);

                return Ok(updatedAppointment);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }


        // PATCH: api/appointment/{businessId}/{appointmentId}/cancel
        [HttpPatch("{businessId:guid}/{appointmentId:int}/cancel")]
        public async Task<ActionResult<AppointmentResponseDto>> CancelAppointment(Guid businessId, int appointmentId)
        {
            try
            {
                var cancelledAppointment = await _appointmentService.CancelAppointment(businessId, appointmentId);

                return Ok(cancelledAppointment);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }



        // PATCH: api/appointment/{businessId}/{appointmentId}/complete
        [Authorize]
        [HttpPatch("{businessId:guid}/{appointmentId:int}/complete")]
        public async Task<ActionResult<AppointmentResponseDto>> CompleteAppointment(
            Guid businessId,
            int appointmentId)
        {
            var ownerClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (!Guid.TryParse(ownerClaim, out Guid ownerId))
                return Unauthorized();

            try
            {
                var completedAppointment =
                    await _appointmentService.CompleteAppointment(
                        businessId,
                        appointmentId,
                        ownerId);

                return Ok(completedAppointment);
            }
            catch (InvalidOperationException ex)
            {
                if (ex.Message == "Appointment not found.")
                    return NotFound(new { message = ex.Message });

                return Conflict(new { message = ex.Message });
            }
        }

    }
}
