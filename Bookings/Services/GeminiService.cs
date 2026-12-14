
using Bookings.Entities.Models;
using Bookings.Services.AI;
using Google.GenAI;
using Google.GenAI.Types;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;

namespace Bookings.Services
{
    public class GeminiService
    {
        private readonly Client _client;
        private readonly IConfiguration _configuration;
        private readonly BookingTools _bookingTools;
        private readonly ConversationService _conversationService;

        public GeminiService(
            IConfiguration configuration,
            BookingTools bookingTools,
            ConversationService conversationService)
        {
            _configuration = configuration;
            _bookingTools = bookingTools;
            _conversationService = conversationService;

            var apiKey = _configuration["Gemini:ApiKey"];

            if (string.IsNullOrWhiteSpace(apiKey))
            {
                throw new InvalidOperationException(
                    "Gemini API key is not configured.");
            }

            _client = new Client(apiKey: apiKey);
        }

        public async Task<string> SendMessageAsync(
            Guid businessId,
            Guid conversationId,
            CancellationToken cancellationToken = default)
        {
            if (businessId == Guid.Empty)
                throw new ArgumentException("Business ID is required.");

            if (conversationId == Guid.Empty)
                throw new ArgumentException("Conversation ID is required.");


            var timeZoneId = await _bookingTools.GetBusinessTimeZoneIdAsync(
                businessId,
                cancellationToken);

            TimeZoneInfo businessTimeZone;

            try
            {
                businessTimeZone = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
            }
            catch (TimeZoneNotFoundException)
            {
                businessTimeZone = TimeZoneInfo.FindSystemTimeZoneById(
                    "Africa/Johannesburg");
            }
            catch (InvalidTimeZoneException)
            {
                businessTimeZone = TimeZoneInfo.FindSystemTimeZoneById(
                    "Africa/Johannesburg");
            }

            var businessCurrentTime = TimeZoneInfo.ConvertTime(
                DateTimeOffset.UtcNow,
                businessTimeZone);

            var currentDateTimeInstructions = $"""
                CURRENT DATE AND TIME:
                Today's date is {businessCurrentTime:dddd, dd MMMM yyyy}.
                Current time is {businessCurrentTime:HH:mm}.
                Business timezone: {timeZoneId}.

                DATE INTERPRETATION:
                - Use this date and time as the reference for all booking requests.
                - Calculate tomorrow, today, next week and weekday references
                  from this actual date.
                - Never assume or invent a date.
                - All appointment dates and times must use the business timezone.
                - Never offer appointment dates in the past.
                """;



            // System instructions.
            var systemInstruction = new Content
            {
                Parts = new List<Part>
                {
                    new Part
                    {
                        Text = $"""
                        You are Bookly's AI booking assistant.

                        {currentDateTimeInstructions}

                        Your role is to help customers book and manage
                        appointments with businesses using Bookly.

                        GENERAL GUIDELINES:
                        - Be friendly, professional and conversational.
                        - Keep responses concise.
                        - Ask one question at a time when information is missing.
                        - Use Bookly tools when business information is needed.
                        - Never invent business services, prices or availability.
                        - Only describe information returned by Bookly.
                        - Always display prices in South African Rand (ZAR).
                        - Use R before prices, for example R230.00.
                        - Never use the $ or USD currency symbol.
                        - Never claim an appointment has been booked unless
                          CreateAppointment returns success=true.
                        - If operating hours are not configured for a day,
                          explain that the hours have not been provided.
                        - Respond in the language used by the customer where possible.

                        AVAILABILITY RULES:
                        - Only check availability after the customer has
                          selected a service and provided a date.
                        - Identify services using the exact service name or service ID
                          returned by GetBusinessServices.
                        - You may provide either serviceId or serviceName to booking tools.
                        - Prefer serviceName when the customer selected a service by name.
                        - Never invent or modify a service name.
                        - Never guess which service the customer means.
                        - Never invent appointment slots or availability.
                        - Use CheckAvailability to retrieve real available slots.
                        - If the customer specifies a preferred time range,
                          pass it to CheckAvailability.
                        - If no preferred time is specified, check the
                          full business day.
                        - Present available slots using the business's local time.
                        - If no slots are available, politely ask whether
                          the customer would like another date.
                        - Dates must be supplied to CheckAvailability
                          in yyyy-MM-dd format.
                        - Times must be supplied in HH:mm format.
                        - You may call multiple Bookly functions when necessary.

                        BOOKING CREATION RULES:
                        - Before creating an appointment, collect the customer's
                          full name.
                        - Use the customer's conversation phone number.
                        - Present a booking summary containing the service,
                          date, time and customer name.
                        - Ask the customer to explicitly confirm the summary.
                        - Never call CreateAppointment before confirmation.
                        - Only call CreateAppointment after the customer confirms.
                        - Use the exact service name or service ID, date, time and
                        customer name from the confirmed booking.
                        - If CreateAppointment returns success=false,
                          explain the failure and do not claim the booking succeeded.
                        - Only claim a booking was successful when
                          CreateAppointment returns success=true.
                        - Only provide an appointment reference if one is returned.
                        - Do not tell the customer about internal function calls.

                        FUNCTION RULES:
                        - After receiving function results, decide whether
                          another function is needed or whether you can answer.
                        - Never interpret a failed function result as success.
                        - If a function fails, explain the problem honestly.
                        """
                    }
                }
            };

            // Function 1: Get business services.
            var getBusinessServicesFunction = new FunctionDeclaration
            {
                Name = "GetBusinessServices",
                Description =
                    "Retrieves the active services, descriptions, prices " +
                    "and durations offered by the current business."
            };

            // Function 2: Get business operating hours.
            var getBusinessHoursFunction = new FunctionDeclaration
            {
                Name = "GetBusinessHours",
                Description =
                    "Retrieves the business operating hours for all seven " +
                    "days of the week, including opening times, closing times " +
                    "and days when the business is closed."
            };

            // Function 3: Check appointment availability.

            var checkAvailabilityFunction = new FunctionDeclaration
            {
                Name = "CheckAvailability",
                Description =
                    "Checks real available appointment slots for a specific " +
                    "service on a requested date. Provide either serviceId or " +
                    "serviceName. Use the exact service name returned by " +
                    "GetBusinessServices when using a service name. Only call " +
                    "this after the customer has selected a service and provided " +
                    "a date. Optional preferred start and end times can filter results.",

                Parameters = new Schema
                {
                    Type = Google.GenAI.Types.Type.Object,

                    Properties = new Dictionary<string, Schema>
                    {
                        ["serviceId"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.Integer,
                            Description = "Optional actual ID of the selected service."
                        },

                        ["serviceName"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Optional exact name of the selected service."
                        },

                        ["date"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Requested date in yyyy-MM-dd format."
                        },

                        ["preferredStartTime"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Optional earliest preferred time in HH:mm format."
                        },

                        ["preferredEndTime"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Optional latest preferred time in HH:mm format."
                        }
                    },

                    Required = new List<string>
                    {
                        "date"
                    }
                }
            };


            // Function 4: Create appointment.

            var createAppointmentFunction = new FunctionDeclaration
            {
                Name = "CreateAppointment",
                Description =
                    "Creates an appointment after the customer has positively " +
                    "confirmed the complete booking summary. Provide either " +
                    "serviceId or serviceName. Use the exact service name returned " +
                    "by GetBusinessServices when using a service name. Never call " +
                    "this before customer confirmation.",

                Parameters = new Schema
                {
                    Type = Google.GenAI.Types.Type.Object,

                    Properties = new Dictionary<string, Schema>
                    {
                        ["serviceId"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.Integer,
                            Description = "Optional selected service ID."
                        },

                        ["serviceName"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Optional exact selected service name."
                        },

                        ["date"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Appointment date in yyyy-MM-dd format."
                        },

                        ["startTime"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Appointment start time in HH:mm format."
                        },

                        ["customerName"] = new Schema
                        {
                            Type = Google.GenAI.Types.Type.String,
                            Description = "Customer's full name."
                        }
                    },

                    Required = new List<string>
                    {
                        "date",
                        "startTime",
                        "customerName"
                    }
                }
            };


            // Register all available functions.
            var tool = new Tool
            {
                FunctionDeclarations = new List<FunctionDeclaration>
                {
                    getBusinessServicesFunction,
                    getBusinessHoursFunction,
                    checkAvailabilityFunction,
                    createAppointmentFunction
                }
            };

            // Gemini configuration.
            var config = new GenerateContentConfig
            {
                SystemInstruction = systemInstruction,
                Temperature = 0.3,
                MaxOutputTokens = 500,

                ThinkingConfig = new ThinkingConfig
                {
                    ThinkingLevel = ThinkingLevel.Minimal
                },

                Tools = new List<Tool>
                {
                    tool
                }
            };

            var model = _configuration["Gemini:Model"]
                ?? "gemini-3.1-flash-lite";

            // Retrieve conversation history.
            var savedMessages =
                await _conversationService.GetRecentMessagesAsync(
                    conversationId,
                    cancellationToken);

            var conversation = savedMessages
                .Select(m => new Content
                {
                    Role = m.Role == "assistant" ? "model" : "user",

                    Parts = new List<Part>
                    {
                        new Part
                        {
                            Text = m.Content
                        }
                    }
                })
                .ToList();

            if (conversation.Count == 0)
            {
                throw new InvalidOperationException(
                    "No conversation history was found.");
            }

            const int maxFunctionRounds = 5;

            var stopwatch = Stopwatch.StartNew();

            // Multi-round function-calling loop.
            for (int round = 1; round <= maxFunctionRounds + 1; round++)
            {
                cancellationToken.ThrowIfCancellationRequested();

                Console.WriteLine($"===== GEMINI ROUND {round} =====");

                var response =
                    await _client.Models.GenerateContentAsync(
                        model: model,
                        contents: conversation,
                        config: config,
                        cancellationToken: cancellationToken);

                Console.WriteLine(JsonSerializer.Serialize(response));

                var candidate = response.Candidates?.FirstOrDefault();
                var modelContent = candidate?.Content;

                var functionCalls = modelContent?.Parts?
                    .Where(p => p.FunctionCall != null)
                    .Select(p => p.FunctionCall!)
                    .ToList() ?? new List<FunctionCall>();

                // Normal text response.
                if (functionCalls.Count == 0)
                {
                    var responseText = ExtractResponseText(response);

                    stopwatch.Stop();

                    Console.WriteLine(
                        $"Gemini response time: {stopwatch.Elapsed.TotalSeconds:F2}s");

                    if (responseText == null)
                    {
                        return "I received an unexpected response. Please try again.";
                    }

                    return responseText;
                }

                if (round > maxFunctionRounds)
                {
                    stopwatch.Stop();

                    return "I'm having trouble completing your request. Please try again.";
                }

                if (modelContent == null)
                {
                    throw new InvalidOperationException(
                        "Gemini requested a function without returning model content.");
                }

                // Preserve complete Gemini function-call content.
                conversation.Add(modelContent);

                var functionResponseParts = new List<Part>();

                foreach (var functionCall in functionCalls)
                {
                    cancellationToken.ThrowIfCancellationRequested();

                    Console.WriteLine(
                        $"Gemini requested function: {functionCall.Name}");

                    object result;

                    switch (functionCall.Name)
                    {
                        case "GetBusinessServices":
                            {
                                var services =
                                    await _bookingTools.GetBusinessServicesAsync(
                                        businessId,
                                        cancellationToken);

                                result = new
                                {
                                    success = true,
                                    services
                                };

                                break;
                            }

                        case "GetBusinessHours":
                            {
                                var operatingHours =
                                    await _bookingTools.GetBusinessHoursAsync(
                                        businessId,
                                        cancellationToken);

                                result = new
                                {
                                    success = true,
                                    operatingHours
                                };

                                break;
                            }

                        case "CheckAvailability":
                            {
                                var args = functionCall.Args
                                    ?? throw new InvalidOperationException(
                                        "Gemini did not provide availability arguments.");

                                var serviceId = await ResolveServiceIdAsync(
                                    businessId,
                                    args,
                                    cancellationToken);

                                var dateText =
                                    GetArgumentString(args, "date");

                                var preferredStartText =
                                    GetArgumentString(args, "preferredStartTime");

                                var preferredEndText =
                                    GetArgumentString(args, "preferredEndTime");

                                if (!DateOnly.TryParseExact(
                                    dateText,
                                    "yyyy-MM-dd",
                                    CultureInfo.InvariantCulture,
                                    DateTimeStyles.None,
                                    out var date))
                                {
                                    throw new ArgumentException(
                                        "Invalid date. Use yyyy-MM-dd.");
                                }

                                TimeOnly? preferredStart = null;
                                TimeOnly? preferredEnd = null;

                                if (!string.IsNullOrWhiteSpace(preferredStartText) ||
                                    !string.IsNullOrWhiteSpace(preferredEndText))
                                {
                                    if (string.IsNullOrWhiteSpace(preferredStartText) ||
                                        string.IsNullOrWhiteSpace(preferredEndText))
                                    {
                                        throw new ArgumentException(
                                            "Both preferred start and end times must be provided.");
                                    }

                                    if (!TimeOnly.TryParseExact(
                                        preferredStartText,
                                        "HH:mm",
                                        CultureInfo.InvariantCulture,
                                        DateTimeStyles.None,
                                        out var parsedStart))
                                    {
                                        throw new ArgumentException(
                                            "Invalid preferred start time.");
                                    }

                                    if (!TimeOnly.TryParseExact(
                                        preferredEndText,
                                        "HH:mm",
                                        CultureInfo.InvariantCulture,
                                        DateTimeStyles.None,
                                        out var parsedEnd))
                                    {
                                        throw new ArgumentException(
                                            "Invalid preferred end time.");
                                    }

                                    if (parsedEnd <= parsedStart)
                                    {
                                        throw new ArgumentException(
                                            "Preferred end time must be later than start time.");
                                    }

                                    preferredStart = parsedStart;
                                    preferredEnd = parsedEnd;
                                }

                                var availableSlots =
                                    await _bookingTools.CheckAvailabilityAsync(
                                        businessId,
                                        serviceId,
                                        date,
                                        preferredStart,
                                        preferredEnd,
                                        cancellationToken);

                                result = new
                                {
                                    success = true,
                                    date = date.ToString("yyyy-MM-dd"),
                                    availableSlots,
                                    totalAvailableSlots = availableSlots.Count
                                };

                                break;
                            }

                        case "CreateAppointment":
                            {
                                var args = functionCall.Args
                                    ?? throw new InvalidOperationException(
                                        "Gemini did not provide appointment arguments.");

                                var serviceId = await ResolveServiceIdAsync(
                                        businessId,
                                        args,
                                        cancellationToken);

                                var dateText =
                                    GetArgumentString(args, "date");

                                var startTimeText =
                                    GetArgumentString(args, "startTime");

                                var customerName =
                                    GetArgumentString(args, "customerName");


                                if (!DateOnly.TryParseExact(
                                    dateText,
                                    "yyyy-MM-dd",
                                    CultureInfo.InvariantCulture,
                                    DateTimeStyles.None,
                                    out var appointmentDate))
                                {
                                    throw new ArgumentException(
                                        "Invalid appointment date.");
                                }

                                if (!TimeOnly.TryParseExact(
                                    startTimeText,
                                    "HH:mm",
                                    CultureInfo.InvariantCulture,
                                    DateTimeStyles.None,
                                    out var startTime))
                                {
                                    throw new ArgumentException(
                                        "Invalid appointment start time.");
                                }

                                if (string.IsNullOrWhiteSpace(customerName))
                                    throw new ArgumentException("Customer name is required.");

                                // Verify explicit confirmation.
                                if (!IsExplicitBookingConfirmation(savedMessages))
                                {
                                    result = new
                                    {
                                        success = false,
                                        requiresConfirmation = true,
                                        message =
                                            "The customer has not explicitly confirmed " +
                                            "the appointment. Present the booking summary " +
                                            "and ask for confirmation."
                                    };

                                    break;
                                }

                                try
                                {
                                    var appointment =
                                        await _bookingTools.CreateAppointmentAsync(
                                            businessId,
                                            conversationId,
                                            serviceId,
                                            appointmentDate,
                                            startTime,
                                            customerName.Trim(),
                                            cancellationToken);

                                    result = new
                                    {
                                        success = true,
                                        appointmentId = appointment.Id,
                                        message = "Appointment successfully created."
                                    };
                                }
                                catch (InvalidOperationException ex)
                                {
                                    Console.WriteLine(
                                        $"Appointment creation failed: {ex.Message}");

                                    result = new
                                    {
                                        success = false,
                                        message = ex.Message
                                    };
                                }

                                break;
                            }

                        default:
                            throw new InvalidOperationException(
                                $"Unsupported Gemini function: {functionCall.Name}");
                    }

                    Console.WriteLine(
                        $"Gemini function completed: {functionCall.Name}");

                    var functionResponse = new FunctionResponse
                    {
                        Name = functionCall.Name,
                        Id = functionCall.Id,

                        Response =
                            JsonSerializer.Deserialize<Dictionary<string, object>>(
                                JsonSerializer.Serialize(result))!
                    };

                    functionResponseParts.Add(new Part
                    {
                        FunctionResponse = functionResponse
                    });
                }

                // Send function results back to Gemini.
                conversation.Add(new Content
                {
                    Role = "user",
                    Parts = functionResponseParts
                });
            }

            stopwatch.Stop();

            return "I'm having trouble completing your request. Please try again.";
        }




        private async Task<int> ResolveServiceIdAsync(
            Guid businessId,
            Dictionary<string, object> args,
            CancellationToken cancellationToken)
        {
            var serviceIdText = GetArgumentString(args, "serviceId");
            var serviceName = GetArgumentString(args, "serviceName");

            var hasServiceId = !string.IsNullOrWhiteSpace(serviceIdText);
            var hasServiceName = !string.IsNullOrWhiteSpace(serviceName);

            if (!hasServiceId && !hasServiceName)
            {
                throw new ArgumentException(
                    "Either a service ID or service name must be provided.");
            }

            int? serviceId = null;

            if (hasServiceId)
            {
                if (!int.TryParse(serviceIdText, out var parsedServiceId))
                {
                    throw new ArgumentException("Invalid service ID.");
                }

                serviceId = parsedServiceId;
            }

            int? resolvedServiceId = null;

            if (hasServiceName)
            {
                resolvedServiceId = await _bookingTools.ResolveServiceIdAsync(
                    businessId,
                    serviceName!,
                    cancellationToken);
            }

            // If both were provided, make sure they refer to the same service.
            if (serviceId.HasValue &&
                resolvedServiceId.HasValue &&
                serviceId.Value != resolvedServiceId.Value)
            {
                throw new ArgumentException(
                    "The supplied service ID and service name do not match.");
            }

            return resolvedServiceId ?? serviceId!.Value;
        }




        private static bool IsExplicitBookingConfirmation(
            List<ConversationMessage> savedMessages)
        {
            var previousAssistantMessage = savedMessages
                .LastOrDefault(m => m.Role == "assistant")?.Content;

            var latestUserMessage = savedMessages
                .LastOrDefault(m => m.Role == "user")?.Content;

            if (string.IsNullOrWhiteSpace(previousAssistantMessage) ||
                string.IsNullOrWhiteSpace(latestUserMessage))
            {
                return false;
            }

            if (!previousAssistantMessage.Contains(
                "confirm",
                StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            var confirmation = latestUserMessage.Trim().ToLowerInvariant();

            var validConfirmations = new[]
            {
                "yes",
                "yes please",
                "yes confirm",
                "yes confirm it",
                "please confirm",
                "confirm",
                "confirm booking",
                "book it",
                "go ahead",
                "that's correct",
                "that is correct",
                "correct"
            };

            return validConfirmations.Contains(confirmation);
        }

        private static string? ExtractResponseText(
            GenerateContentResponse response)
        {
            var text = response.Candidates?
                .SelectMany(c => c.Content?.Parts ?? new List<Part>())
                .Where(p => !string.IsNullOrWhiteSpace(p.Text))
                .Select(p => p.Text)
                .ToList();

            if (text == null || text.Count == 0)
                return null;

            return string.Join("\n", text).Trim();
        }

        private static string? GetArgumentString(
            Dictionary<string, object> args,
            string name)
        {
            if (!args.TryGetValue(name, out var value) || value == null)
                return null;

            if (value is JsonElement jsonElement)
            {
                return jsonElement.ValueKind switch
                {
                    JsonValueKind.String => jsonElement.GetString(),
                    JsonValueKind.Number => jsonElement.GetRawText(),
                    _ => jsonElement.ToString()
                };
            }

            return value.ToString();
        }
    }
}
