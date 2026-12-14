using Bookings.Interfaces;
using PhoneNumbers;

namespace Bookings.Services
{
    public class PhoneNumberNormalizer : IPhoneNumberNormalizer
    {
        private readonly PhoneNumberUtil _phoneUtil;

        public PhoneNumberNormalizer()
        {
            _phoneUtil = PhoneNumberUtil.GetInstance();
        }

        public string Normalize(string phoneNumber)
        {
            if (string.IsNullOrWhiteSpace(phoneNumber))
            {
                throw new ArgumentException(
                    "Customer phone number is required.");
            }

            phoneNumber = phoneNumber.Trim();

            // Support numbers entered as 27821234567
            // without the international + prefix.
            string digitsOnly = new string(
                phoneNumber.Where(char.IsDigit).ToArray());

            if (!phoneNumber.StartsWith("+") &&
                digitsOnly.Length == 11 &&
                digitsOnly.StartsWith("27"))
            {
                phoneNumber = "+" + digitsOnly;
            }

            try
            {
                // South Africa is the default region.
                var parsedNumber = _phoneUtil.Parse(
                    phoneNumber,
                    "ZA");

                if (!_phoneUtil.IsValidNumber(parsedNumber))
                {
                    throw new ArgumentException(
                        "Invalid customer phone number.");
                }

                return _phoneUtil.Format(
                    parsedNumber,
                    PhoneNumberFormat.E164);
            }
            catch (NumberParseException)
            {
                throw new ArgumentException(
                    "Invalid customer phone number.");
            }
        }
    }
}
