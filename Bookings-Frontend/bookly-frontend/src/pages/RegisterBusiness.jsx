import Navbar from '../components/Navbar';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/authContext';
import api from '../api/axios';

const businessTypes = [
    { value: 0, label: 'Hair Salon' },
    { value: 1, label: 'Nail Salon' },
    { value: 2, label: 'Barbershop' },
    { value: 3, label: 'Spa' },
    { value: 4, label: 'Massage Therapy' },
    { value: 5, label: 'Personal Training' },
    { value: 6, label: 'Restaurant' },
    { value: 7, label: 'Other' }
];

const days = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
];

const provinces = [
    'Eastern Cape',
    'Free State',
    'Gauteng',
    'KwaZulu-Natal',
    'Limpopo',
    'Mpumalanga',
    'Northern Cape',
    'North West',
    'Western Cape'
];

const initialHours = days.map((_, index) => ({
    dayOfWeek: index,
    openingTime: index === 0 || index === 6 ? '' : '09:00',
    closingTime: index === 0 || index === 6 ? '' : '17:00',
    isClosed: index === 0 || index === 6
}));

const initialService = {
    name: '',
    description: '',
    price: '',
    durationMinutes: 30,
    isActive: true
};

function RegisterBusiness() {
    const navigate = useNavigate();
    const { accessToken, fetchBusinesses, selectBusiness } = useAuth();

    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        type: 0,

        contactNumber: '',
        contactEmail: '',

        addressLine1: '',
        addressLine2: '',
        city: '',
        province: '',
        postalCode: '',

        operatingHours: initialHours,

        services: [{ ...initialService }]
    });

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    }

    function handleHourChange(dayIndex, field, value) {
        setFormData(previous => ({
            ...previous,
            operatingHours: previous.operatingHours.map(hour =>
                hour.dayOfWeek === dayIndex
                    ? { ...hour, [field]: value }
                    : hour
            )
        }));
    }

    function toggleClosed(dayIndex) {
        const current = formData.operatingHours.find(
            hour => hour.dayOfWeek === dayIndex
        );

        handleHourChange(
            dayIndex,
            'isClosed',
            !current.isClosed
        );
    }

    function handleServiceChange(index, field, value) {
        setFormData(previous => ({
            ...previous,
            services: previous.services.map((service, i) =>
                i === index
                    ? { ...service, [field]: value }
                    : service
            )
        }));
    }

    function addService() {
        setFormData(previous => ({
            ...previous,
            services: [
                ...previous.services,
                { ...initialService }
            ]
        }));
    }

    function removeService(index) {
        if (formData.services.length === 1) return;

        setFormData(previous => ({
            ...previous,
            services: previous.services.filter((_, i) => i !== index)
        }));
    }

    function validateHours() {
        for (const hour of formData.operatingHours) {
            if (hour.isClosed) continue;

            if (!hour.openingTime || !hour.closingTime) {
                alert(
                    `Please provide opening and closing times for ${days[hour.dayOfWeek]}.`
                );
                return false;
            }

            if (hour.closingTime <= hour.openingTime) {
                alert(
                    `Closing time must be later than opening time on ${days[hour.dayOfWeek]}.`
                );
                return false;
            }
        }

        return true;
    }

    function nextStep(e) {
        e.preventDefault();

        const form = e.currentTarget.form;

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        // Validate operating hours before moving to the services step.
        if (step === 3 && !validateHours()) {
            return;
        }

        setErrorMessage('');
        setStep(previous => Math.min(previous + 1, 4));

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    function previousStep() {
        setErrorMessage('');
        setStep(previous => Math.max(previous - 1, 1));

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (!accessToken) {
            setErrorMessage(
                'Your session has expired. Please log in again.'
            );
            return;
        }

        if (!validateHours()) return;

        const payload = {
            name: formData.name,
            description: formData.description,
            type: Number(formData.type),

            contactNumber: formData.contactNumber,
            contactEmail: formData.contactEmail || null,

            addressLine1: formData.addressLine1 || null,
            addressLine2: formData.addressLine2 || null,
            city: formData.city,
            province: formData.province,
            postalCode: formData.postalCode,

            operatingHours: formData.operatingHours.map(hour => ({
                dayOfWeek: hour.dayOfWeek,
                openingTime: hour.isClosed
                    ? null
                    : `${hour.openingTime}:00`,
                closingTime: hour.isClosed
                    ? null
                    : `${hour.closingTime}:00`,
                isClosed: hour.isClosed
            })),

            services: formData.services.map(service => ({
                name: service.name,
                description: service.description,
                price: Number(service.price),
                durationMinutes: Number(service.durationMinutes),
                isActive: service.isActive
            }))
        };

        try {
            setIsSubmitting(true);
            setErrorMessage('');

            const response = await api.post('/business', payload, {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            });

            // Refresh the user's businesses in AuthContext.
            const updatedBusinesses = await fetchBusinesses();

            // Select the business that was just created.
            const createdBusiness = updatedBusinesses?.find(
                business => business.businessId === response.data.businessId
            );

            if (createdBusiness) {
                selectBusiness(createdBusiness.businessId);
            }

            navigate('/dashboard');

        } catch (error) {
            console.error('Business registration failed:', error);

            const data = error.response?.data;

            if (data) {
                if (typeof data === 'string') {
                    setErrorMessage(data);
                } else if (data.errors) {
                    const validationErrors = Object.values(data.errors)
                        .flat()
                        .join(' ');

                    setErrorMessage(
                        validationErrors || 'Please check your information.'
                    );
                } else {
                    setErrorMessage(
                        data.title ||
                        data.message ||
                        'Business registration failed. Please try again.'
                    );
                }
            } else {
                setErrorMessage(
                    error.message ||
                    'Unable to connect to the server. Please try again.'
                );
            }

        } finally {
            setIsSubmitting(false);
        }
    }

    const stepLabels = [
        'Business details',
        'Contact & address',
        'Operating hours',
        'Services'
    ];

    return (
        <>
            <Navbar authenticated />
            <div className="registration-page">
                <div className="container py-5">

                    {/* Header */}
                    <div className="text-center mb-5">
                        <Link to="/dashboard" className="auth-logo">
                            <i className="bi bi-calendar-check me-2"></i>
                            Bookly
                        </Link>

                        <h2 className="registration-title mt-4">
                            Set up your business
                        </h2>

                        <p className="text-secondary">
                            Let's get your business ready to receive bookings.
                        </p>
                    </div>

                    {/* Registration card */}
                    <div className="registration-card mx-auto">

                        {/* Progress */}
                        <div className="registration-progress">

                            <div className="d-flex justify-content-between mb-2">
                                <span className="small fw-semibold">
                                    Step {step} of 4
                                </span>

                                <span className="small text-secondary">
                                    {Math.round((step / 4) * 100)}% completed
                                </span>
                            </div>

                            <div className="progress" style={{ height: '7px' }}>
                                <div
                                    className="progress-bar"
                                    style={{ width: `${(step / 4) * 100}%` }}
                                ></div>
                            </div>

                            <div className="registration-steps mt-4">
                                {stepLabels.map((label, index) => (
                                    <div
                                        key={label}
                                        className={`registration-step ${step === index + 1 ? 'active' : ''
                                            } ${step > index + 1 ? 'completed' : ''
                                            }`}
                                    >
                                        <div className="step-circle">
                                            {step > index + 1
                                                ? <i className="bi bi-check"></i>
                                                : index + 1}
                                        </div>

                                        <span>{label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>

                            {errorMessage && (
                                <div className="alert alert-danger" role="alert">
                                    {errorMessage}
                                </div>
                            )}

                            {/* STEP 1: BUSINESS DETAILS */}
                            {step === 1 && (
                                <div className="registration-form-section">

                                    <h4>Business information</h4>

                                    <p className="text-secondary mb-4">
                                        Tell us a little about your business.
                                    </p>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Business name *
                                        </label>

                                        <input
                                            type="text"
                                            name="name"
                                            className="form-control"
                                            placeholder="e.g. The Modern Barber"
                                            value={formData.name}
                                            onChange={handleChange}
                                            minLength={2}
                                            maxLength={100}
                                            required
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Business description *
                                        </label>

                                        <textarea
                                            name="description"
                                            className="form-control"
                                            rows="4"
                                            placeholder="Describe your business and the services you offer..."
                                            value={formData.description}
                                            onChange={handleChange}
                                            minLength={2}
                                            maxLength={200}
                                            required
                                        ></textarea>

                                        <div className="text-end small text-secondary mt-1">
                                            {formData.description.length}/200
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Business type *
                                        </label>

                                        <select
                                            name="type"
                                            className="form-select"
                                            value={formData.type}
                                            onChange={handleChange}
                                            required
                                        >
                                            {businessTypes.map(type => (
                                                <option
                                                    key={type.value}
                                                    value={type.value}
                                                >
                                                    {type.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                </div>
                            )}

                            {/* STEP 2: CONTACT AND ADDRESS */}
                            {step === 2 && (
                                <div className="registration-form-section">

                                    <h4>Contact information</h4>

                                    <p className="text-secondary mb-4">
                                        How can customers get in touch with your business?
                                    </p>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Contact number *
                                        </label>

                                        <input
                                            type="tel"
                                            name="contactNumber"
                                            className="form-control"
                                            placeholder="e.g. 0821234567"
                                            value={formData.contactNumber}
                                            onChange={handleChange}
                                            pattern="[0-9]{10}"
                                            minLength={10}
                                            maxLength={10}
                                            required
                                        />

                                        <small className="text-secondary">
                                            Enter a 10-digit South African number.
                                        </small>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label">
                                            Contact email
                                        </label>

                                        <input
                                            type="email"
                                            name="contactEmail"
                                            className="form-control"
                                            placeholder="business@example.com"
                                            value={formData.contactEmail}
                                            onChange={handleChange}
                                            maxLength={100}
                                        />
                                    </div>

                                    <hr className="my-4" />

                                    <h5 className="fw-bold mb-3">
                                        Business address
                                    </h5>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Address line 1
                                        </label>

                                        <input
                                            type="text"
                                            name="addressLine1"
                                            className="form-control"
                                            placeholder="Street address"
                                            value={formData.addressLine1}
                                            onChange={handleChange}
                                            maxLength={100}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Address line 2
                                        </label>

                                        <input
                                            type="text"
                                            name="addressLine2"
                                            className="form-control"
                                            placeholder="Building, unit, etc."
                                            value={formData.addressLine2}
                                            onChange={handleChange}
                                            maxLength={100}
                                        />
                                    </div>

                                    <div className="row g-3">

                                        <div className="col-md-6">
                                            <label className="form-label">
                                                City *
                                            </label>

                                            <input
                                                type="text"
                                                name="city"
                                                className="form-control"
                                                value={formData.city}
                                                onChange={handleChange}
                                                minLength={2}
                                                maxLength={100}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label">
                                                Province *
                                            </label>

                                            <select
                                                name="province"
                                                className="form-select"
                                                value={formData.province}
                                                onChange={handleChange}
                                                required
                                            >
                                                <option value="">
                                                    Select province
                                                </option>

                                                {provinces.map(province => (
                                                    <option
                                                        key={province}
                                                        value={province}
                                                    >
                                                        {province}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label">
                                                Postal code *
                                            </label>

                                            <input
                                                type="text"
                                                name="postalCode"
                                                className="form-control"
                                                placeholder="e.g. 8001"
                                                value={formData.postalCode}
                                                onChange={handleChange}
                                                required
                                            />
                                        </div>

                                    </div>
                                </div>
                            )}

                            {/* STEP 3: OPERATING HOURS */}
                            {step === 3 && (
                                <div className="registration-form-section">

                                    <h4>Operating hours</h4>

                                    <p className="text-secondary mb-4">
                                        Set the days and times your business is available.
                                    </p>

                                    <div className="operating-hours-list">

                                        {formData.operatingHours.map(hour => (
                                            <div
                                                key={hour.dayOfWeek}
                                                className="operating-hour-row"
                                            >
                                                <div className="operating-day">
                                                    <strong>
                                                        {days[hour.dayOfWeek]}
                                                    </strong>
                                                </div>

                                                {!hour.isClosed ? (
                                                    <div className="operating-times">

                                                        <input
                                                            type="time"
                                                            className="form-control"
                                                            aria-label={`${days[hour.dayOfWeek]} opening time`}
                                                            value={hour.openingTime}
                                                            onChange={e =>
                                                                handleHourChange(
                                                                    hour.dayOfWeek,
                                                                    'openingTime',
                                                                    e.target.value
                                                                )
                                                            }
                                                        />

                                                        <span className="text-secondary">
                                                            to
                                                        </span>

                                                        <input
                                                            type="time"
                                                            className="form-control"
                                                            aria-label={`${days[hour.dayOfWeek]} closing time`}
                                                            value={hour.closingTime}
                                                            onChange={e =>
                                                                handleHourChange(
                                                                    hour.dayOfWeek,
                                                                    'closingTime',
                                                                    e.target.value
                                                                )
                                                            }
                                                        />

                                                    </div>
                                                ) : (
                                                    <span className="closed-label">
                                                        Closed
                                                    </span>
                                                )}

                                                <div className="form-check form-switch">
                                                    <input
                                                        type="checkbox"
                                                        className="form-check-input"
                                                        checked={hour.isClosed}
                                                        onChange={() =>
                                                            toggleClosed(hour.dayOfWeek)
                                                        }
                                                        aria-label={`Close ${days[hour.dayOfWeek]}`}
                                                    />
                                                </div>
                                            </div>
                                        ))}

                                    </div>

                                    <div className="alert alert-light border mt-4 mb-0">
                                        <i className="bi bi-info-circle me-2 text-primary"></i>
                                        You can change your operating hours at any time from your dashboard.
                                    </div>

                                </div>
                            )}

                            {/* STEP 4: SERVICES */}
                            {step === 4 && (
                                <div className="registration-form-section">

                                    <h4>Your services</h4>

                                    <p className="text-secondary mb-4">
                                        Add the services customers can book at your business.
                                    </p>

                                    {formData.services.map((service, index) => (
                                        <div
                                            className="service-form-card mb-4"
                                            key={index}
                                        >

                                            <div className="d-flex justify-content-between align-items-center mb-3">

                                                <h6 className="fw-bold mb-0">
                                                    Service {index + 1}
                                                </h6>

                                                {formData.services.length > 1 && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger"
                                                        onClick={() => removeService(index)}
                                                    >
                                                        <i className="bi bi-trash me-1"></i>
                                                        Remove
                                                    </button>
                                                )}

                                            </div>

                                            <div className="mb-3">
                                                <label className="form-label">
                                                    Service name *
                                                </label>

                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    placeholder="e.g. Haircut"
                                                    value={service.name}
                                                    onChange={e =>
                                                        handleServiceChange(
                                                            index,
                                                            'name',
                                                            e.target.value
                                                        )
                                                    }
                                                    minLength={2}
                                                    maxLength={100}
                                                    required
                                                />
                                            </div>

                                            <div className="mb-3">
                                                <label className="form-label">
                                                    Description *
                                                </label>

                                                <textarea
                                                    className="form-control"
                                                    rows="2"
                                                    placeholder="Describe this service..."
                                                    value={service.description}
                                                    onChange={e =>
                                                        handleServiceChange(
                                                            index,
                                                            'description',
                                                            e.target.value
                                                        )
                                                    }
                                                    minLength={2}
                                                    maxLength={250}
                                                    required
                                                ></textarea>
                                            </div>

                                            <div className="row g-3">

                                                <div className="col-md-6">
                                                    <label className="form-label">
                                                        Price (R) *
                                                    </label>

                                                    <input
                                                        type="number"
                                                        className="form-control"
                                                        placeholder="150.00"
                                                        value={service.price}
                                                        onChange={e =>
                                                            handleServiceChange(
                                                                index,
                                                                'price',
                                                                e.target.value
                                                            )
                                                        }
                                                        min="0"
                                                        step="0.01"
                                                        required
                                                    />
                                                </div>

                                                <div className="col-md-6">
                                                    <label className="form-label">
                                                        Duration (minutes) *
                                                    </label>

                                                    <input
                                                        type="number"
                                                        className="form-control"
                                                        value={service.durationMinutes}
                                                        onChange={e =>
                                                            handleServiceChange(
                                                                index,
                                                                'durationMinutes',
                                                                e.target.value
                                                            )
                                                        }
                                                        min="1"
                                                        step="1"
                                                        required
                                                    />
                                                </div>

                                            </div>

                                        </div>
                                    ))}

                                    <button
                                        type="button"
                                        className="btn btn-outline-primary"
                                        onClick={addService}
                                    >
                                        <i className="bi bi-plus-lg me-2"></i>
                                        Add another service
                                    </button>

                                </div>
                            )}

                            {/* NAVIGATION */}
                            <div className="registration-actions">

                                {step > 1 ? (
                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary px-4"
                                        onClick={previousStep}
                                        disabled={isSubmitting}
                                    >
                                        <i className="bi bi-arrow-left me-2"></i>
                                        Back
                                    </button>
                                ) : (
                                    <Link
                                        to="/dashboard"
                                        className="btn btn-outline-secondary px-4"
                                    >
                                        Cancel
                                    </Link>
                                )}

                                {step < 4 ? (
                                    <button
                                        type="button"
                                        className="btn btn-primary px-4"
                                        onClick={nextStep}
                                    >
                                        Continue
                                        <i className="bi bi-arrow-right ms-2"></i>
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        className="btn btn-primary px-4"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting
                                            ? 'Registering...'
                                            : 'Complete registration'}

                                        {!isSubmitting && (
                                            <i className="bi bi-check-circle ms-2"></i>
                                        )}
                                    </button>
                                )}

                            </div>

                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}

export default RegisterBusiness;
