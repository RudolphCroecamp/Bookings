
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/authContext';
import api from '../../api/axios';
import '../../styles/OperatingHours.css';

const DAYS = [
    { value: 1, label: 'Monday', short: 'MON' },
    { value: 2, label: 'Tuesday', short: 'TUE' },
    { value: 3, label: 'Wednesday', short: 'WED' },
    { value: 4, label: 'Thursday', short: 'THU' },
    { value: 5, label: 'Friday', short: 'FRI' },
    { value: 6, label: 'Saturday', short: 'SAT' },
    { value: 0, label: 'Sunday', short: 'SUN' }
];

const DEFAULT_OPENING = '09:00';
const DEFAULT_CLOSING = '17:00';

function formatTime(value) {
    if (!value) return '';

    return value.substring(0, 5);
}

function OperatingHours() {
    const { selectedBusiness } = useAuth();

    const [hours, setHours] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const fetchOperatingHours = useCallback(async () => {
        if (!selectedBusiness?.businessId) {
            setHours([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setErrorMessage('');
            setSuccessMessage('');

            const response = await api.get(
                `/business/${selectedBusiness.businessId}/operating-hours`
            );

            const existingHours = response.data || [];

            // Ensure that all seven days are represented.
            const formattedHours = DAYS.map(day => {
                const existing = existingHours.find(
                    hour => Number(hour.dayOfWeek) === day.value
                );

                return {
                    id: existing?.id ?? 0,
                    dayOfWeek: day.value,
                    isClosed: existing?.isClosed ?? true,
                    openingTime: existing?.isClosed
                        ? ''
                        : formatTime(existing?.openingTime) || DEFAULT_OPENING,
                    closingTime: existing?.isClosed
                        ? ''
                        : formatTime(existing?.closingTime) || DEFAULT_CLOSING
                };
            });

            setHours(formattedHours);
        } catch (error) {
            console.error('Error fetching operating hours:', error);

            setErrorMessage(
                error.response?.data?.message ||
                'Unable to load operating hours. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, [selectedBusiness?.businessId]);

    useEffect(() => {
        fetchOperatingHours();
    }, [fetchOperatingHours]);

    function handleDayToggle(dayOfWeek) {
        setHours(previous =>
            previous.map(day => {
                if (day.dayOfWeek !== dayOfWeek) return day;

                const openingTime = day.openingTime || DEFAULT_OPENING;
                const closingTime = day.closingTime || DEFAULT_CLOSING;

                return {
                    ...day,
                    isClosed: !day.isClosed,
                    openingTime,
                    closingTime
                };
            })
        );

        setSuccessMessage('');
        setErrorMessage('');
    }

    function handleTimeChange(dayOfWeek, field, value) {
        setHours(previous =>
            previous.map(day =>
                day.dayOfWeek === dayOfWeek
                    ? { ...day, [field]: value }
                    : day
            )
        );

        setSuccessMessage('');
        setErrorMessage('');
    }

    const openDays = hours.filter(day => !day.isClosed).length;
    const closedDays = hours.length - openDays;

    const hasInvalidHours = hours.some(day => {
        if (day.isClosed) return false;

        if (!day.openingTime || !day.closingTime) return true;

        return day.closingTime <= day.openingTime;
    });

    async function handleSave() {
        if (!selectedBusiness?.businessId) return;

        if (hasInvalidHours) {
            setErrorMessage(
                'Please check your opening and closing times. Closing time must be after opening time.'
            );
            return;
        }

        try {
            setSaving(true);
            setErrorMessage('');
            setSuccessMessage('');

            const payload = hours.map(day => ({
                dayOfWeek: day.dayOfWeek,
                isClosed: day.isClosed,
                openingTime: day.isClosed
                    ? null
                    : `${day.openingTime}:00`,
                closingTime: day.isClosed
                    ? null
                    : `${day.closingTime}:00`
            }));

            await api.put(
                `/business/${selectedBusiness.businessId}/operating-hours`,
                payload
            );

            setSuccessMessage('Operating hours updated successfully.');

            // Reload saved values from the database.
            await fetchOperatingHours();
        } catch (error) {
            console.error('Error updating operating hours:', error);

            setErrorMessage(
                error.response?.data?.message ||
                'Unable to save operating hours. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    }

    if (!selectedBusiness) {
        return (
            <div className="operating-page">
                <div className="operating-empty">
                    <i className="bi bi-shop"></i>
                    <h2>No business selected</h2>
                    <p>Select a business before managing its operating hours.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="operating-page">

            {/* HEADER */}
            <div className="operating-header">
                <div>
                    <div className="operating-eyebrow">
                        BUSINESS SETTINGS
                    </div>

                    <h1>Operating Hours</h1>

                    <p>
                        Manage when {selectedBusiness.name} is available
                        for appointments.
                    </p>
                </div>

                <button
                    type="button"
                    className="operating-save-btn"
                    onClick={handleSave}
                    disabled={loading || saving || hasInvalidHours}
                >
                    {saving ? (
                        <>
                            <span className="spinner-border spinner-border-sm"></span>
                            Saving...
                        </>
                    ) : (
                        <>
                            <i className="bi bi-check-lg"></i>
                            Save Changes
                        </>
                    )}
                </button>
            </div>

            {/* SUMMARY */}
            <div className="operating-summary">
                <div className="operating-summary-icon">
                    <i className="bi bi-clock-history"></i>
                </div>

                <div className="operating-summary-item">
                    <span>Business</span>
                    <strong>{selectedBusiness.name}</strong>
                </div>

                <div className="operating-summary-divider"></div>

                <div className="operating-summary-item">
                    <span>Open days</span>
                    <strong>{openDays} / 7</strong>
                </div>

                <div className="operating-summary-divider"></div>

                <div className="operating-summary-item">
                    <span>Closed days</span>
                    <strong>{closedDays}</strong>
                </div>
            </div>

            {/* ALERTS */}
            {errorMessage && (
                <div className="operating-alert operating-alert-error">
                    <i className="bi bi-exclamation-circle"></i>
                    {errorMessage}
                </div>
            )}

            {successMessage && (
                <div className="operating-alert operating-alert-success">
                    <i className="bi bi-check-circle"></i>
                    {successMessage}
                </div>
            )}

            {/* WEEKLY SCHEDULE */}
            <div className="operating-content">
                <div className="operating-section-heading">
                    <div>
                        <h2>Weekly schedule</h2>
                        <p>
                            Set the hours your business is available
                            for bookings.
                        </p>
                    </div>

                    <span className="operating-timezone">
                        <i className="bi bi-globe2"></i>
                        {selectedBusiness.timeZoneId || 'Business local time'}
                    </span>
                </div>

                {loading ? (
                    <div className="operating-loading">
                        <div className="spinner-border"></div>
                        <span>Loading operating hours...</span>
                    </div>
                ) : (
                    <div className="operating-schedule">
                        {hours.map(day => {
                            const dayInfo = DAYS.find(
                                item => item.value === day.dayOfWeek
                            );

                            return (
                                <div
                                    className={`operating-day ${day.isClosed ? 'day-closed' : ''}`}
                                    key={day.dayOfWeek}
                                >
                                    <div className="operating-day-name">
                                        <span className="operating-day-short">
                                            {dayInfo.short}
                                        </span>

                                        <strong>{dayInfo.label}</strong>
                                    </div>

                                    <div className="operating-day-controls">
                                        {day.isClosed ? (
                                            <span className="operating-closed-label">
                                                <i className="bi bi-moon"></i>
                                                Closed
                                            </span>
                                        ) : (
                                            <>
                                                <div className="operating-time-field">
                                                    <label htmlFor={`opening-${day.dayOfWeek}`}>
                                                        Opens
                                                    </label>

                                                    <input
                                                        id={`opening-${day.dayOfWeek}`}
                                                        type="time"
                                                        value={day.openingTime}
                                                        onChange={e =>
                                                            handleTimeChange(
                                                                day.dayOfWeek,
                                                                'openingTime',
                                                                e.target.value
                                                            )
                                                        }
                                                    />
                                                </div>

                                                <span className="operating-time-separator">
                                                    to
                                                </span>

                                                <div className="operating-time-field">
                                                    <label htmlFor={`closing-${day.dayOfWeek}`}>
                                                        Closes
                                                    </label>

                                                    <input
                                                        id={`closing-${day.dayOfWeek}`}
                                                        type="time"
                                                        value={day.closingTime}
                                                        onChange={e =>
                                                            handleTimeChange(
                                                                day.dayOfWeek,
                                                                'closingTime',
                                                                e.target.value
                                                            )
                                                        }
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <label className="operating-toggle">
                                        <input
                                            type="checkbox"
                                            checked={!day.isClosed}
                                            onChange={() =>
                                                handleDayToggle(day.dayOfWeek)
                                            }
                                        />

                                        <span className="operating-toggle-track"></span>

                                        <span className="operating-toggle-text">
                                            {day.isClosed ? 'Closed' : 'Open'}
                                        </span>
                                    </label>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* FOOTER NOTE */}
            <div className="operating-note">
                <i className="bi bi-info-circle"></i>
                <p>
                    Your operating hours determine when customers can
                    book appointments. Changes will apply to future
                    availability checks.
                </p>
            </div>
        </div>
    );
}

export default OperatingHours;
