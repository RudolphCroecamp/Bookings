
import { useMemo, useState } from 'react';
import '../styles/AppointmentCalendar.css';

import {
    formatSouthAfricanTime
} from '../utils/dateTime.js';

const TIME_ZONE = 'Africa/Johannesburg';
const START_HOUR = 7;
const END_HOUR = 20;
const SLOT_MINUTES = 30;
const SLOT_HEIGHT = 38;

const TOTAL_SLOTS =
    ((END_HOUR - START_HOUR) * 60) / SLOT_MINUTES;

const CALENDAR_HEIGHT = TOTAL_SLOTS * SLOT_HEIGHT;

function getTodayKey() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

function addDays(dateKey, amount) {
    const date = new Date(`${dateKey}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + amount);

    return date.toISOString().slice(0, 10);
}

function getMonday(dateKey) {
    const date = new Date(`${dateKey}T12:00:00Z`);
    const day = date.getUTCDay();

    return addDays(dateKey, -(day === 0 ? 6 : day - 1));
}

function getDateKey(dateValue) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date(dateValue));

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

function getMinutes(dateValue) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(new Date(dateValue));

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return Number(values.hour) * 60 + Number(values.minute);
}

function formatDay(dateKey, options) {
    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'UTC',
        ...options
    }).format(new Date(`${dateKey}T12:00:00Z`));
}

function formatRange(startKey, endKey, mode) {
    if (mode === 'day') {
        return formatDay(startKey, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    }

    return `${formatDay(startKey, {
        day: 'numeric',
        month: 'short'
    })} – ${formatDay(endKey, {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    })}`;
}

function getStatusClass(status) {
    const value = String(status).toLowerCase();

    if (value === '1' || value === 'confirmed') return 'confirmed';
    if (value === '2' || value === 'cancelled') return 'cancelled';
    if (value === '3' || value === 'completed') return 'completed';

    return 'pending';
}

function getStatusLabel(status) {
    const value = String(status).toLowerCase();

    if (value === '1' || value === 'confirmed') return 'Confirmed';
    if (value === '2' || value === 'cancelled') return 'Cancelled';
    if (value === '3' || value === 'completed') return 'Completed';

    return 'Pending';
}

function getAppointmentValue(appointment, camelCase, pascalCase) {
    return appointment[camelCase] ?? appointment[pascalCase];
}

export default function AppointmentCalendar({
    appointments = [],
    onAppointmentClick,
    onSlotClick
}) {

    console.log(appointments);

    const [mode, setMode] = useState('week');
    const [currentDate, setCurrentDate] = useState(getTodayKey());

    const weekStart = getMonday(currentDate);

    const days = useMemo(() => {
        if (mode === 'day') {
            return [currentDate];
        }

        return Array.from(
            { length: 7 },
            (_, index) => addDays(weekStart, index)
        );
    }, [mode, currentDate, weekStart]);

    const rangeTitle = formatRange(
        days[0],
        days[days.length - 1],
        mode
    );

    const timeSlots = Array.from(
        { length: TOTAL_SLOTS },
        (_, index) => START_HOUR * 60 + index * SLOT_MINUTES
    );

    function navigate(direction) {
        const amount = mode === 'day' ? 1 : 7;

        setCurrentDate(
            addDays(currentDate, amount * direction)
        );
    }

    function handleSlotClick(dateKey, minutes) {
        const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
        const mins = String(minutes % 60).padStart(2, '0');

        // The selected calendar time is South African local time.
        const selectedDate = new Date(
            `${dateKey}T${hours}:${mins}:00+02:00`
        );

        onSlotClick?.(selectedDate);
    }

    function getAppointmentsForDay(dateKey) {
        return appointments.filter(appointment => {
            const startTime = getAppointmentValue(
                appointment,
                'startTime',
                'StartTime'
            );

            return startTime && getDateKey(startTime) === dateKey;
        });
    }

    function getAppointmentStyle(appointment) {
        const startTime = getAppointmentValue(
            appointment,
            'startTime',
            'StartTime'
        );

        const endTime = getAppointmentValue(
            appointment,
            'endTime',
            'EndTime'
        );

        // Both values are converted to South African local minutes.
        const startMinutes = getMinutes(startTime);
        const endMinutes = getMinutes(endTime);

        const visibleStart = START_HOUR * 60;
        const visibleEnd = END_HOUR * 60;

        const clippedStart = Math.max(startMinutes, visibleStart);
        const clippedEnd = Math.min(endMinutes, visibleEnd);

        const top =
            ((clippedStart - visibleStart) / SLOT_MINUTES) * SLOT_HEIGHT;

        const height =
            ((clippedEnd - clippedStart) / SLOT_MINUTES) * SLOT_HEIGHT;

        return {
            top: `${top}px`,
            height: `${Math.max(height, 24)}px`
        };
    }

    return (
        <section className="bookly-calendar">

            <div className="calendar-toolbar">

                <div className="calendar-toolbar-left">

                    <div className="calendar-navigation">
                        <button
                            type="button"
                            className="calendar-nav-button"
                            onClick={() => navigate(-1)}
                            aria-label="Previous"
                        >
                            ‹
                        </button>

                        <button
                            type="button"
                            className="calendar-nav-button"
                            onClick={() => navigate(1)}
                            aria-label="Next"
                        >
                            ›
                        </button>
                    </div>

                    <button
                        type="button"
                        className="calendar-today-button"
                        onClick={() => setCurrentDate(getTodayKey())}
                    >
                        Today
                    </button>

                    <h2 className="calendar-range-title">
                        {rangeTitle}
                    </h2>

                </div>

                <div className="calendar-view-switch">
                    <button
                        type="button"
                        className={mode === 'day' ? 'active' : ''}
                        onClick={() => setMode('day')}
                    >
                        Day
                    </button>

                    <button
                        type="button"
                        className={mode === 'week' ? 'active' : ''}
                        onClick={() => setMode('week')}
                    >
                        Week
                    </button>
                </div>

            </div>

            <div className="calendar-scroll">

                <div
                    className={`calendar-grid ${mode === 'day' ? 'day-mode' : 'week-mode'}`}
                    style={{
                        '--calendar-days': days.length,
                        '--calendar-height': `${CALENDAR_HEIGHT}px`,
                        '--calendar-slot-height': `${SLOT_HEIGHT}px`,
                        '--calendar-total-slots': TOTAL_SLOTS
                    }}
                >

                    <div className="calendar-header">

                        <div className="calendar-time-heading" />

                        {days.map(dateKey => (
                            <div
                                key={dateKey}
                                className={`calendar-day-heading ${
                                    dateKey === getTodayKey() ? 'is-today' : ''
                                }`}
                            >
                                <span>
                                    {formatDay(dateKey, {
                                        weekday: 'short'
                                    })}
                                </span>

                                <strong>
                                    {formatDay(dateKey, {
                                        day: 'numeric'
                                    })}
                                </strong>
                            </div>
                        ))}

                    </div>

                    <div className="calendar-body">

                        <div className="calendar-time-column">

                            {timeSlots.map(minutes => (
                                <div
                                    className="calendar-time-label"
                                    key={minutes}
                                >
                                    {minutes % 60 === 0
                                        ? `${String(Math.floor(minutes / 60)).padStart(2, '0')}:00`
                                        : ''}
                                </div>
                            ))}

                        </div>

                        {days.map(dateKey => {

                            const dayAppointments =
                                getAppointmentsForDay(dateKey);

                            return (
                                <div
                                    className="calendar-day-column"
                                    key={dateKey}
                                >

                                    <div className="calendar-slots">

                                        {timeSlots.map(minutes => (
                                            <button
                                                type="button"
                                                key={minutes}
                                                className="calendar-slot"
                                                aria-label={`Create appointment on ${dateKey} at ${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`}
                                                onClick={() =>
                                                    handleSlotClick(dateKey, minutes)
                                                }
                                            />
                                        ))}

                                    </div>

                                    <div className="calendar-appointments">

                                        {dayAppointments.map(appointment => {

                                            const startTime =
                                                getAppointmentValue(
                                                    appointment,
                                                    'startTime',
                                                    'StartTime'
                                                );

                                            const endTime =
                                                getAppointmentValue(
                                                    appointment,
                                                    'endTime',
                                                    'EndTime'
                                                );

                                            const startMinutes =
                                                getMinutes(startTime);

                                            const endMinutes =
                                                getMinutes(endTime);

                                            if (
                                                endMinutes <= START_HOUR * 60 ||
                                                startMinutes >= END_HOUR * 60
                                            ) {
                                                return null;
                                            }

                                            const status =
                                                getAppointmentValue(
                                                    appointment,
                                                    'status',
                                                    'Status'
                                                );

                                            const customerName =
                                                getAppointmentValue(
                                                    appointment,
                                                    'customerName',
                                                    'CustomerName'
                                                );

                                            return (
                                                <button
                                                    type="button"
                                                    key={
                                                        appointment.id ??
                                                        appointment.Id
                                                    }
                                                    className={`calendar-appointment ${getStatusClass(status)}`}
                                                    style={getAppointmentStyle(appointment)}
                                                    onClick={() =>
                                                        onAppointmentClick?.(appointment)
                                                    }
                                                    title={`${customerName} · ${formatSouthAfricanTime(startTime)} – ${formatSouthAfricanTime(endTime)}`}
                                                >

                                                    <strong>
                                                        {customerName}
                                                    </strong>

                                                    <span>
                                                        {formatSouthAfricanTime(startTime)}
                                                        {' – '}
                                                        {formatSouthAfricanTime(endTime)}
                                                    </span>

                                                    <small>
                                                        {getStatusLabel(status)}
                                                    </small>

                                                </button>
                                            );
                                        })}

                                    </div>

                                </div>
                            );
                        })}

                    </div>
                </div>
            </div>

            <div className="calendar-legend">
                <span><i className="pending" /> Pending</span>
                <span><i className="confirmed" /> Confirmed</span>
                <span><i className="cancelled" /> Cancelled</span>
                <span><i className="completed" /> Completed</span>
            </div>

        </section>
    );
}
