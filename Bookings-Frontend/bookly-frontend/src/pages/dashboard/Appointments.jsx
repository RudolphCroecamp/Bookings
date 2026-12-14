
import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '../../context/authContext.jsx';
import api from '../../api/axios.js';

import AppointmentCalendar from '../../components/AppointmentCalendar.jsx';

import '../../styles/Appointments.css';

const STATUS = {
    PENDING: 0,
    CONFIRMED: 1,
    CANCELLED: 2,
    COMPLETED: 3
};

const statusLabels = {
    0: 'Pending',
    1: 'Confirmed',
    2: 'Cancelled',
    3: 'Completed'
};

function formatDate(dateValue) {
    if (!dateValue) return '—';

    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'Africa/Johannesburg',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(new Date(dateValue));
}

function formatTime(dateValue) {
    if (!dateValue) return '—';

    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'Africa/Johannesburg',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    }).format(new Date(dateValue));
}

function toDateTimeLocal(dateValue) {
    if (!dateValue) return '';

    const date = new Date(dateValue);

    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Johannesburg',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

function localDateTimeToUtc(value) {
    if (!value) return null;

    const [datePart, timePart] = value.split('T');

    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes] = timePart.split(':').map(Number);

    // Interpret the input as a South African local time.
    const localAsUtc = new Date(Date.UTC(
        year,
        month - 1,
        day,
        hours,
        minutes
    ));

    // South Africa is UTC+2.
    localAsUtc.setUTCHours(localAsUtc.getUTCHours() - 2);

    return localAsUtc.toISOString();
}

function getErrorMessage(error) {
    return (
        error.response?.data?.message ||
        error.response?.data?.title ||
        'Something went wrong. Please try again.'
    );
}

function Appointments() {
    const { selectedBusiness } = useAuth();

    const [appointments, setAppointments] = useState([]);
    const [services, setServices] = useState([]);
    const [servicesLoading, setServicesLoading] = useState(false);

    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('');

    const [appointmentView, setAppointmentView] = useState('calendar');

    const [showModal, setShowModal] = useState(false);
    const [editingAppointment, setEditingAppointment] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [isCompleting, setIsCompleting] = useState(false);



    const emptyForm = {
        customerName: '',
        customerPhone: '',
        serviceId: '',
        startTime: '',
        endTime: ''
    };

    const [formData, setFormData] = useState(emptyForm);

    async function fetchAppointments() {
        if (!selectedBusiness?.businessId) {
            setAppointments([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setErrorMessage('');

            const response = await api.get(
                `/appointment/${selectedBusiness.businessId}`
            );

            setAppointments(response.data || []);
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    async function fetchServices() {
        if (!selectedBusiness?.businessId) {
            setServices([]);
            return;
        }

        try {
            setServicesLoading(true);

            const response = await api.get(
                `/business/${selectedBusiness.businessId}/services`
            );

            setServices(
                (response.data || []).filter(service => service.isActive)
            );
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setServicesLoading(false);
        }
    }

    useEffect(() => {
        fetchAppointments();
        fetchServices();
    }, [selectedBusiness?.businessId]);

    const filteredAppointments = useMemo(() => {
        return appointments.filter(appointment => {
            const matchesSearch =
                appointment.customerName
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                appointment.customerPhone
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase());

            const matchesStatus =
                statusFilter === 'all' ||
                Number(appointment.status) === Number(statusFilter);

            const appointmentDate = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Africa/Johannesburg',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).format(new Date(appointment.startTime));

            const matchesDate =
                !dateFilter || appointmentDate === dateFilter;

            return matchesSearch && matchesStatus && matchesDate;
        });
    }, [appointments, searchTerm, statusFilter, dateFilter]);

    const summary = useMemo(() => {
        return {
            total: appointments.length,
            pending: appointments.filter(
                a => Number(a.status) === STATUS.PENDING
            ).length,
            confirmed: appointments.filter(
                a => Number(a.status) === STATUS.CONFIRMED
            ).length,
            completed: appointments.filter(
                a => Number(a.status) === STATUS.COMPLETED
            ).length
        };
    }, [appointments]);

    // Open the create modal.
    // If a calendar slot was selected, use its date and time.
    function openCreateModal(selectedDate = null) {
        const firstService = services[0];

        let newForm = {
            ...emptyForm,
            serviceId: firstService ? String(firstService.id) : ''
        };

        // New Appointment button: default to today at midnight.
        if (!selectedDate) {
            const today = new Date();
            today.setHours(12, 0, 0, 0);

            newForm.startTime = toDateTimeLocal(today.toISOString());
        } else {
            // Calendar click: preserve the selected date and time.
            const startDate = selectedDate instanceof Date
                ? selectedDate
                : new Date(selectedDate);

            if (Number.isNaN(startDate.getTime())) {
                console.error('Invalid selected date:', selectedDate);
                return;
            }

            newForm.startTime = toDateTimeLocal(startDate.toISOString());
        }

        if (firstService) {
            newForm.endTime = addMinutesToLocalDateTime(
                newForm.startTime,
                firstService.durationMinutes
            );
        }

        setEditingAppointment(null);
        setFormData(newForm);
        setErrorMessage('');
        setShowModal(true);
    }


    function addMinutesToLocalDateTime(value, minutes) {
        if (!value || !minutes) return '';

        const [datePart, timePart] = value.split('T');
        const [year, month, day] = datePart.split('-').map(Number);
        const [hours, mins] = timePart.split(':').map(Number);

        const date = new Date(Date.UTC(
            year,
            month - 1,
            day,
            hours,
            mins + minutes
        ));

        const pad = number => String(number).padStart(2, '0');

        return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
    }


    // Open the edit modal.
    function openEditModal(appointment) {
        setEditingAppointment(appointment);

        setFormData({
            customerName: appointment.customerName || '',
            customerPhone: appointment.customerPhone || '',
            serviceId: appointment.serviceId
                ? String(appointment.serviceId)
                : '',
            startTime: toDateTimeLocal(appointment.startTime),
            endTime: toDateTimeLocal(appointment.endTime)
        });

        setErrorMessage('');
        setShowModal(true);
    }

    function closeModal() {
        if (isSubmitting) return;

        setShowModal(false);
        setEditingAppointment(null);
        setFormData(emptyForm);
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData(previous => {
            const updated = {
                ...previous,
                [name]: value
            };

            // When the service changes, update the appointment duration.
            if (name === 'serviceId' || name === 'startTime') {
                const selectedService = services.find(
                    service => String(service.id) ===
                        String(
                            name === 'serviceId'
                                ? value
                                : previous.serviceId
                        )
                );

                if (selectedService && updated.startTime) {
                    updated.endTime = addMinutesToLocalDateTime(
                        updated.startTime,
                        selectedService.durationMinutes
                    );
                }
            }

            return updated;
        });
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!selectedBusiness?.businessId) return;

        if (
            !formData.customerName.trim() ||
            !formData.customerPhone.trim() ||
            !formData.serviceId ||
            !formData.startTime ||
            !formData.endTime
        ) {
            setErrorMessage('Please complete all appointment fields.');
            return;
        }

        const startTime = new Date(
            localDateTimeToUtc(formData.startTime)
        );

        const endTime = new Date(
            localDateTimeToUtc(formData.endTime)
        );

        if (endTime <= startTime) {
            setErrorMessage('The end time must be after the start time.');
            return;
        }

        const payload = {
            businessId: selectedBusiness.businessId,
            serviceId: Number(formData.serviceId),
            startTime: localDateTimeToUtc(formData.startTime),
            endTime: localDateTimeToUtc(formData.endTime),
            customerName: formData.customerName.trim(),
            customerPhone: formData.customerPhone.trim(),
            bookingSource: 0

            // status: editingAppointment ? Number(editingAppointment.status): STATUS.CONFIRMED,
        };

        try {
            setIsSubmitting(true);
            setErrorMessage('');

            if (editingAppointment) {
                await api.put(
                    `/appointment/${selectedBusiness.businessId}/${editingAppointment.id}`,
                    {
                        ...payload,
                        id: editingAppointment.id
                    }
                );

                setSuccessMessage('Appointment updated successfully.');
            } else {
                await api.post('/appointment', payload);

                setSuccessMessage('Appointment created successfully.');
            }

            setShowModal(false);
            setEditingAppointment(null);
            setFormData(emptyForm);

            await fetchAppointments();
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleConfirm(appointmentId) {
        try {
            setErrorMessage('');
            setSuccessMessage('');

            await api.patch(
                `/appointment/${selectedBusiness.businessId}/${appointmentId}/confirm`
            );

            setAppointments(previous =>
                previous.map(appointment =>
                    appointment.id === appointmentId
                        ? { ...appointment, status: STATUS.CONFIRMED }
                        : appointment
                )
            );

            setSuccessMessage('Appointment confirmed successfully.');
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        }
    }


    async function handleComplete(appointmentId) {
        const confirmed = window.confirm(
            'Are you sure you want to mark this appointment as completed?'
        );

        if (!confirmed) return;

        try {
            setIsCompleting(true);
            setErrorMessage('');
            setSuccessMessage('');

            await api.patch(
                `/appointment/${selectedBusiness.businessId}/${appointmentId}/complete`
            );

            // Update the appointment in the frontend
            setAppointments(previous =>
                previous.map(appointment =>
                    appointment.id === appointmentId
                        ? { ...appointment, status: STATUS.COMPLETED }
                        : appointment
                )
            );

            // Close the modal
            setShowModal(false);
            setEditingAppointment(null);
            setFormData(emptyForm);

            setSuccessMessage(
                'Appointment completed successfully. Loyalty rewards have been checked.'
            );

        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsCompleting(false);
        }
    }

    async function handleCancel(appointmentId) {
        const confirmed = window.confirm(
            'Are you sure you want to cancel this appointment?'
        );

        if (!confirmed) return;

        try {
            setErrorMessage('');
            setSuccessMessage('');

            await api.patch(
                `/appointment/${selectedBusiness.businessId}/${appointmentId}/cancel`
            );

            setAppointments(previous =>
                previous.map(appointment =>
                    appointment.id === appointmentId
                        ? { ...appointment, status: STATUS.CANCELLED }
                        : appointment
                )
            );

            setSuccessMessage('Appointment cancelled successfully.');
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        }
    }

    function clearFilters() {
        setSearchTerm('');
        setStatusFilter('all');
        setDateFilter('');
    }

    if (!selectedBusiness) {
        return (
            <div className="appointments-page">
                <div className="appointments-empty-business">
                    <div className="appointments-empty-icon">
                        <i className="bi bi-calendar2-x"></i>
                    </div>
                    <h2>No business selected</h2>
                    <p>
                        Select a business from the sidebar to manage its appointments.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="appointments-page">

            {/* PAGE HEADER */}
            <div className="appointments-header">
                <div>
                    <span className="appointments-eyebrow">
                        BOOKING MANAGEMENT
                    </span>

                    <h1>Appointments</h1>

                    <p>
                        Manage your bookings, keep track of customers and
                        stay on top of your schedule.
                    </p>
                </div>

                <button
                    className="appointments-primary-button"
                    onClick={() => openCreateModal()}
                >
                    <i className="bi bi-plus-lg"></i>
                    New appointment
                </button>
            </div>

            {/* NOTIFICATIONS */}
            {errorMessage && !showModal && (
                <div className="appointments-alert appointments-alert-error">
                    <i className="bi bi-exclamation-circle"></i>
                    <span>{errorMessage}</span>
                    <button onClick={() => setErrorMessage('')}>
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>
            )}

            {successMessage && (
                <div className="appointments-alert appointments-alert-success">
                    <i className="bi bi-check-circle"></i>
                    <span>{successMessage}</span>
                    <button onClick={() => setSuccessMessage('')}>
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>
            )}

            {/* SUMMARY */}
            <section className="appointments-summary">
                <div className="appointment-summary-card">
                    <div className="appointment-summary-top">
                        <span>Total appointments</span>
                        <div className="summary-icon summary-icon-dark">
                            <i className="bi bi-calendar-week"></i>
                        </div>
                    </div>
                    <strong>{summary.total}</strong>
                    <small>All bookings</small>
                </div>

                <div className="appointment-summary-card">
                    <div className="appointment-summary-top">
                        <span>Pending</span>
                        <div className="summary-icon summary-icon-yellow">
                            <i className="bi bi-hourglass-split"></i>
                        </div>
                    </div>
                    <strong>{summary.pending}</strong>
                    <small>Awaiting confirmation</small>
                </div>

                <div className="appointment-summary-card">
                    <div className="appointment-summary-top">
                        <span>Confirmed</span>
                        <div className="summary-icon summary-icon-green">
                            <i className="bi bi-check2-circle"></i>
                        </div>
                    </div>
                    <strong>{summary.confirmed}</strong>
                    <small>Confirmed bookings</small>
                </div>

                <div className="appointment-summary-card">
                    <div className="appointment-summary-top">
                        <span>Completed</span>
                        <div className="summary-icon summary-icon-grey">
                            <i className="bi bi-check-all"></i>
                        </div>
                    </div>
                    <strong>{summary.completed}</strong>
                    <small>Completed bookings</small>
                </div>
            </section>

            {/* APPOINTMENTS PANEL */}
            <section className="appointments-panel">

                <div className="appointments-panel-header">
                    <div>
                        <h2>All appointments</h2>
                        <p>
                            {filteredAppointments.length} appointment
                            {filteredAppointments.length !== 1 ? 's' : ''} found
                        </p>
                    </div>

                    <button
                        className="appointments-refresh-button"
                        onClick={fetchAppointments}
                        disabled={loading}
                        title="Refresh appointments"
                    >
                        <i className={`bi bi-arrow-clockwise ${loading ? 'spin' : ''}`}></i>
                        Refresh
                    </button>
                </div>

                {/* FILTERS */}
                <div className="appointments-filters">
                    <div className="appointments-search">
                        <i className="bi bi-search"></i>
                        <input
                            type="text"
                            placeholder="Search by customer or phone..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                        aria-label="Filter by status"
                    >
                        <option value="all">All statuses</option>
                        <option value={STATUS.PENDING}>Pending</option>
                        <option value={STATUS.CONFIRMED}>Confirmed</option>
                        <option value={STATUS.COMPLETED}>Completed</option>
                        <option value={STATUS.CANCELLED}>Cancelled</option>
                    </select>

                    <input
                        type="date"
                        value={dateFilter}
                        onChange={e => setDateFilter(e.target.value)}
                        aria-label="Filter by appointment date"
                    />

                    <button
                        className="appointments-clear-button"
                        onClick={clearFilters}
                    >
                        Clear filters
                    </button>
                </div>

                {/* VIEW SWITCHER */}
                <div className="appointments-view-switch">
                    <button
                        type="button"
                        className={appointmentView === 'calendar' ? 'active' : ''}
                        onClick={() => setAppointmentView('calendar')}
                    >
                        <i className="bi bi-calendar-week"></i>
                        Calendar
                    </button>

                    <button
                        type="button"
                        className={appointmentView === 'list' ? 'active' : ''}
                        onClick={() => setAppointmentView('list')}
                    >
                        <i className="bi bi-list-ul"></i>
                        List
                    </button>
                </div>

                {/* CALENDAR VIEW */}
                {appointmentView === 'calendar' && (
                    loading ? (
                        <div className="appointments-loading">
                            <div className="appointments-spinner"></div>
                            <span>Loading appointments...</span>
                        </div>
                    ) : (
                        <AppointmentCalendar
                            appointments={filteredAppointments}
                            onAppointmentClick={openEditModal}
                            onSlotClick={openCreateModal}
                        />
                    )
                )}

                {/* LIST VIEW */}
                {appointmentView === 'list' && (
                    loading ? (
                        <div className="appointments-loading">
                            <div className="appointments-spinner"></div>
                            <span>Loading appointments...</span>
                        </div>
                    ) : filteredAppointments.length === 0 ? (
                        <div className="appointments-empty">
                            <div className="appointments-empty-icon">
                                <i className="bi bi-calendar2-week"></i>
                            </div>

                            <h3>
                                {appointments.length === 0
                                    ? 'No appointments yet'
                                    : 'No matching appointments'}
                            </h3>

                            <p>
                                {appointments.length === 0
                                    ? 'Your bookings will appear here once customers start booking.'
                                    : 'Try changing your search or filters.'}
                            </p>

                            {appointments.length === 0 && (
                                <button
                                    className="appointments-primary-button"
                                    onClick={openCreateModal}
                                >
                                    <i className="bi bi-plus-lg"></i>
                                    Create appointment
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="appointments-table-wrapper">
                            <table className="appointments-table">
                                <thead>
                                    <tr>
                                        <th>Customer</th>
                                        <th>Service</th>
                                        <th>Date & time</th>
                                        <th>Phone number</th>
                                        <th>Status</th>
                                        <th className="appointments-actions-heading">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredAppointments.map(appointment => {
                                        const status = Number(appointment.status);

                                        return (
                                            <tr key={appointment.id}>
                                                <td>
                                                    <div className="appointment-customer">
                                                        <div className="appointment-avatar">
                                                            {appointment.customerName
                                                                ?.charAt(0)
                                                                .toUpperCase()}
                                                        </div>

                                                        <div>
                                                            <strong>
                                                                {appointment.customerName}
                                                            </strong>
                                                            <small>
                                                                Appointment #{appointment.id}
                                                            </small>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="appointment-service-name">
                                                        {services.find(
                                                            service => service.id === appointment.serviceId
                                                        )?.name || 'Service unavailable'}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="appointment-date">
                                                        <strong>
                                                            {formatDate(appointment.startTime)}
                                                        </strong>
                                                        <small>
                                                            {formatTime(appointment.startTime)}
                                                            {' – '}
                                                            {formatTime(appointment.endTime)}
                                                        </small>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="appointment-phone">
                                                        {appointment.customerPhone}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span className={`appointment-status status-${status}`}>
                                                        <span></span>
                                                        {statusLabels[status] || 'Unknown'}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="appointment-actions">
                                                        {status === STATUS.PENDING && (
                                                            <button
                                                                className="appointment-action-confirm"
                                                                onClick={() => handleConfirm(appointment.id)}
                                                                title="Confirm appointment"
                                                            >
                                                                <i className="bi bi-check-lg"></i>
                                                            </button>
                                                        )}

                                                        {(status === STATUS.PENDING ||
                                                            status === STATUS.CONFIRMED) && (
                                                                <>
                                                                    <button
                                                                        className="appointment-action-edit"
                                                                        onClick={() => openEditModal(appointment)}
                                                                        title="Edit appointment"
                                                                    >
                                                                        <i className="bi bi-pencil"></i>
                                                                    </button>

                                                                    <button
                                                                        className="appointment-action-cancel"
                                                                        onClick={() => handleCancel(appointment.id)}
                                                                        title="Cancel appointment"
                                                                    >
                                                                        <i className="bi bi-x-lg"></i>
                                                                    </button>
                                                                </>
                                                            )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )
                )}
            </section>

            {/* CREATE / EDIT MODAL */}
            {showModal && (
                <div
                    className="appointment-modal-backdrop"
                    onMouseDown={event => {
                        if (event.target === event.currentTarget) closeModal();
                    }}
                >
                    <div className="appointment-modal">

                        <div className="appointment-modal-header">
                            <div>
                                <span className="appointments-eyebrow">
                                    BOOKING DETAILS
                                </span>

                                <h2>
                                    {editingAppointment
                                        ? 'Edit appointment'
                                        : 'New appointment'}
                                </h2>

                                <p>
                                    {editingAppointment
                                        ? 'Update the customer and appointment details.'
                                        : 'Enter the details to create a new booking.'}
                                </p>
                            </div>

                            <button
                                className="appointment-modal-close"
                                onClick={closeModal}
                                disabled={isSubmitting}
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>
                        </div>

                        {errorMessage && (
                            <div className="appointments-alert appointments-alert-error">
                                <i className="bi bi-exclamation-circle"></i>
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="appointment-form-group">
                                <label htmlFor="customerName">Customer name</label>
                                <input
                                    id="customerName"
                                    name="customerName"
                                    type="text"
                                    placeholder="Enter customer name"
                                    value={formData.customerName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="appointment-form-group">
                                <label htmlFor="customerPhone">Phone number</label>
                                <input
                                    id="customerPhone"
                                    name="customerPhone"
                                    type="tel"
                                    placeholder="Enter phone number"
                                    value={formData.customerPhone}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="appointment-form-group">
                                <label htmlFor="serviceId">Service</label>

                                <select
                                    id="serviceId"
                                    name="serviceId"
                                    value={formData.serviceId}
                                    onChange={handleChange}
                                    required
                                    disabled={servicesLoading || services.length === 0}
                                >
                                    <option value="">
                                        {servicesLoading
                                            ? 'Loading services...'
                                            : services.length === 0
                                                ? 'No active services available'
                                                : 'Select a service'}
                                    </option>

                                    {services.map(service => (
                                        <option
                                            key={service.id}
                                            value={service.id}
                                        >
                                            {service.name} — {service.durationMinutes} min
                                        </option>
                                    ))}
                                </select>

                                {services.length === 0 && !servicesLoading && (
                                    <small>
                                        Add an active service to your business before creating appointments.
                                    </small>
                                )}
                            </div>


                            <div className="appointment-form-row">
                                <div className="appointment-form-group">
                                    <label htmlFor="startTime">Start date & time</label>
                                    <input
                                        id="startTime"
                                        name="startTime"
                                        type="datetime-local"
                                        value={formData.startTime}
                                        onChange={handleChange}
                                        step="60"
                                        required
                                    />
                                </div>

                                <div className="appointment-form-group">
                                    <label htmlFor="endTime">End date & time</label>
                                    <input
                                        id="endTime"
                                        name="endTime"
                                        type="datetime-local"
                                        value={formData.endTime}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="appointment-form-note">
                                <i className="bi bi-info-circle"></i>
                                Appointment times are interpreted in South African time (SAST).
                                Your business operating hours and availability are validated
                                by the server.
                            </div>


                            <div className="appointment-modal-actions">

                                {/* CLOSE */}
                                <button
                                    type="button"
                                    className="appointment-modal-cancel"
                                    onClick={closeModal}
                                    disabled={isSubmitting || isCompleting}
                                >
                                    Close
                                </button>

                                {/* CANCEL APPOINTMENT */}
                                {editingAppointment &&
                                    [STATUS.PENDING, STATUS.CONFIRMED].includes(
                                        Number(editingAppointment.status)
                                    ) && (
                                        <button
                                            type="button"
                                            className="appointment-cancel-button"
                                            onClick={() => handleCancel(editingAppointment.id)}
                                            disabled={isSubmitting || isCompleting}
                                        >
                                            <i className="bi bi-x-circle"></i>
                                            Cancel appointment
                                        </button>
                                    )}

                                {/* MARK AS COMPLETED */}
                                {editingAppointment &&
                                    Number(editingAppointment.status) === STATUS.CONFIRMED && (
                                        <button
                                            type="button"
                                            className="appointment-complete-button"
                                            onClick={() => handleComplete(editingAppointment.id)}
                                            disabled={isSubmitting || isCompleting}
                                        >
                                            {isCompleting ? (
                                                <>
                                                    <span className="appointment-button-spinner"></span>
                                                    Completing...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="bi bi-check2-circle"></i>
                                                    Mark as completed
                                                </>
                                            )}
                                        </button>
                                    )}

                                {/* SAVE / CREATE */}
                                {(!editingAppointment ||
                                    [STATUS.PENDING, STATUS.CONFIRMED].includes(
                                        Number(editingAppointment.status)
                                    )) && (
                                        <button
                                            type="submit"
                                            className="appointments-primary-button"
                                            disabled={isSubmitting || isCompleting}
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <span className="appointment-button-spinner"></span>
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="bi bi-check-lg"></i>
                                                    {editingAppointment
                                                        ? 'Save changes'
                                                        : 'Create appointment'}
                                                </>
                                            )}
                                        </button>
                                    )}

                            </div>

                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Appointments;
