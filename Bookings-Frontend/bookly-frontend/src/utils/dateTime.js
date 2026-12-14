
const TIME_ZONE = 'Africa/Johannesburg';

/**
 * Converts a UTC timestamp into a South African date/time string.
 */
export function formatSouthAfricanDateTime(value) {
    if (!value) return '';

    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: TIME_ZONE,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).format(new Date(value));
}

/**
 * Converts a UTC timestamp into a South African time string.
 */
export function formatSouthAfricanTime(value) {
    if (!value) return '';

    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).format(new Date(value));
}

/**
 * Converts a UTC timestamp into a South African date string.
 */
export function formatSouthAfricanDate(value) {
    if (!value) return '';

    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: TIME_ZONE,
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(new Date(value));
}

/**
 * Converts a UTC timestamp to a datetime-local input value.
 */
export function toSouthAfricanDateTimeLocal(value) {
    if (!value) return '';

    const date = new Date(value);

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date);

    const get = (type) => parts.find(p => p.type === type)?.value;

    return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

/**
 * Converts a South African datetime-local value into UTC.
 */
export function southAfricanDateTimeToUtc(value) {
    if (!value) return null;

    return new Date(`${value}:00+02:00`).toISOString();
}
