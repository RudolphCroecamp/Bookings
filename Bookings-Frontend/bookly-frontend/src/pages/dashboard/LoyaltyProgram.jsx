
import { useEffect, useState } from 'react';

import { useAuth } from '../../context/authContext.jsx';
import api from '../../api/axios.js';

import '../../styles/LoyaltyProgram.css';

const REWARD_TYPES = {
    CUSTOM: 0,
    FREE_SERVICE: 1,
    PERCENTAGE: 2,
    FIXED: 3
};

const QUALIFICATION_TYPES = {
    ALL_SERVICES: 0,
    SELECTED_SERVICES: 1
};

const defaultForm = {
    name: 'Loyalty Rewards',
    isActive: false,
    requiredVisits: 10,
    rewardType: REWARD_TYPES.CUSTOM,
    rewardValue: '',
    rewardDescription: '',
    expiryDays: '',
    qualificationType: QUALIFICATION_TYPES.ALL_SERVICES,
    qualifyingServiceIds: [],
    rewardServiceId: ''
};

function getErrorMessage(error) {
    return (
        error.response?.data?.message ||
        error.response?.data?.title ||
        'Something went wrong. Please try again.'
    );
}

function LoyaltyProgram() {
    const { selectedBusiness } = useAuth();
    const businessId = selectedBusiness?.businessId;

    const [formData, setFormData] = useState(defaultForm);
    const [services, setServices] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (!businessId) {
            setLoading(false);
            return;
        }

        loadPageData();
    }, [businessId]);

    async function loadPageData() {
        setLoading(true);
        setErrorMessage('');
        setSuccessMessage('');

        try {
            const [programResult, servicesResult] = await Promise.all([
                api.get(`/loyalty/${businessId}`),
                api.get(`/business/${businessId}/services`)
            ]);

            const program = programResult.data;
            const serviceList = Array.isArray(servicesResult.data)
                ? servicesResult.data
                : [];

            setServices(serviceList.filter(service => service.isActive));

            if (!program) {
                setFormData({
                    ...defaultForm,
                    qualifyingServiceIds: []
                });
                return;
            }

            setFormData({
                name: program.name ?? 'Loyalty Rewards',
                isActive: program.isActive ?? false,
                requiredVisits: program.requiredVisits ?? 10,
                rewardType: program.rewardType ?? REWARD_TYPES.CUSTOM,
                rewardValue: program.rewardValue ?? '',
                rewardDescription: program.rewardDescription ?? '',
                expiryDays: program.expiryDays ?? '',
                qualificationType:
                    program.qualificationType ??
                    QUALIFICATION_TYPES.ALL_SERVICES,
                qualifyingServiceIds:
                    program.qualifyingServiceIds ??
                    program.qualifyingServices?.map(item => item.serviceId) ??
                    [],
                rewardServiceId: program.rewardServiceId
                    ? String(program.rewardServiceId)
                    : ''
            });
        } catch (error) {
            console.error('Error loading loyalty programme:', error);
            setErrorMessage(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    function handleChange(event) {
        const { name, value, type, checked } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]:
                type === 'checkbox'
                    ? checked
                    : ['rewardType', 'qualificationType'].includes(name)
                        ? Number(value)
                        : value
        }));
    }

    function handleServiceToggle(serviceId) {
        setFormData(previous => {
            const exists = previous.qualifyingServiceIds.includes(serviceId);

            return {
                ...previous,
                qualifyingServiceIds: exists
                    ? previous.qualifyingServiceIds.filter(id => id !== serviceId)
                    : [...previous.qualifyingServiceIds, serviceId]
            };
        });
    }

    function validateForm() {
        if (!formData.name.trim()) {
            return 'Please enter a programme name.';
        }

        if (
            !Number.isInteger(Number(formData.requiredVisits)) ||
            Number(formData.requiredVisits) < 1
        ) {
            return 'Required visits must be at least 1.';
        }

        if (
            formData.qualificationType ===
            QUALIFICATION_TYPES.SELECTED_SERVICES &&
            formData.qualifyingServiceIds.length === 0
        ) {
            return 'Please select at least one qualifying service.';
        }

        if (
            Number(formData.rewardType) === REWARD_TYPES.FREE_SERVICE &&
            !formData.rewardServiceId
        ) {
            return 'Please select the free service customers will receive.';
        }

        if (
            [REWARD_TYPES.PERCENTAGE, REWARD_TYPES.FIXED].includes(
                Number(formData.rewardType)
            ) &&
            (formData.rewardValue === '' ||
                Number(formData.rewardValue) <= 0)
        ) {
            return 'Please enter a valid reward value.';
        }

        if (
            formData.rewardType === REWARD_TYPES.PERCENTAGE &&
            Number(formData.rewardValue) > 100
        ) {
            return 'A percentage discount cannot exceed 100%.';
        }

        if (
            formData.expiryDays !== '' &&
            (!Number.isInteger(Number(formData.expiryDays)) ||
                Number(formData.expiryDays) < 1)
        ) {
            return 'Reward expiry must be at least 1 day, or left empty.';
        }

        return '';
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setErrorMessage('');
        setSuccessMessage('');

        const validationError = validateForm();

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        const payload = {
            name: formData.name.trim(),
            isActive: formData.isActive,
            requiredVisits: Number(formData.requiredVisits),
            rewardType: Number(formData.rewardType),
            rewardValue:
                Number(formData.rewardType) === REWARD_TYPES.FREE_SERVICE ||
                    formData.rewardValue === ''
                    ? null
                    : Number(formData.rewardValue),
            rewardDescription: formData.rewardDescription.trim(),
            expiryDays:
                formData.expiryDays === ''
                    ? null
                    : Number(formData.expiryDays),
            qualificationType: Number(formData.qualificationType),
            qualifyingServiceIds:
                formData.qualificationType ===
                    QUALIFICATION_TYPES.SELECTED_SERVICES
                    ? formData.qualifyingServiceIds
                    : [],
            rewardServiceId:
                Number(formData.rewardType) === REWARD_TYPES.FREE_SERVICE
                    ? Number(formData.rewardServiceId)
                    : null
        };

        setSaving(true);

        try {
            await api.put(`/loyalty/${businessId}`, payload);

            setSuccessMessage('Your loyalty programme has been saved.');

            // Reload the saved values from the API.
            // await loadPageData();
        } catch (error) {
            console.error('Error saving loyalty programme:', error);
            setErrorMessage(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="loyalty-page">
                <div className="loyalty-loading">
                    <div className="spinner-border" role="status" />
                    <p>Loading loyalty programme...</p>
                </div>
            </div>
        );
    }

    if (!businessId) {
        return (
            <div className="loyalty-page">
                <div className="loyalty-empty">
                    <h2>No business selected</h2>
                    <p>Select a business before managing its loyalty programme.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="loyalty-page">
            <div className="loyalty-header">
                <div>
                    <span className="loyalty-eyebrow">CUSTOMER RETENTION</span>
                    <h1>Loyalty programme</h1>
                    <p>
                        Reward returning customers and give them another
                        reason to book with your business.
                    </p>
                </div>

                <div className="loyalty-header-icon">
                    <i className="bi bi-award" />
                </div>
            </div>

            {errorMessage && (
                <div className="loyalty-alert loyalty-alert-error">
                    <i className="bi bi-exclamation-circle" />
                    {errorMessage}
                </div>
            )}

            {successMessage && (
                <div className="loyalty-alert loyalty-alert-success">
                    <i className="bi bi-check-circle" />
                    {successMessage}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div className="loyalty-main-grid">
                    <div className="loyalty-settings">
                        {/* Programme status */}
                        <section className="loyalty-card">
                            <div className="loyalty-card-heading">
                                <div>
                                    <span className="loyalty-section-number">01</span>
                                    <h2>Programme settings</h2>
                                    <p>Set up the basic details of your programme.</p>
                                </div>

                                <label className="loyalty-switch">
                                    <input
                                        type="checkbox"
                                        name="isActive"
                                        checked={formData.isActive}
                                        onChange={handleChange}
                                    />
                                    <span className="loyalty-switch-track" />
                                </label>
                            </div>

                            <div className="loyalty-status-row">
                                <span
                                    className={`loyalty-status-dot ${formData.isActive ? 'active' : ''
                                        }`}
                                />
                                <span>
                                    {formData.isActive
                                        ? 'Programme is active'
                                        : 'Programme is currently disabled'}
                                </span>
                            </div>

                            <div className="loyalty-field">
                                <label htmlFor="loyaltyName">
                                    Programme name
                                </label>
                                <input
                                    id="loyaltyName"
                                    type="text"
                                    name="name"
                                    className="form-control"
                                    value={formData.name}
                                    onChange={handleChange}
                                    maxLength={100}
                                    required
                                />
                            </div>
                        </section>

                        {/* Qualification */}
                        <section className="loyalty-card">
                            <div className="loyalty-card-heading">
                                <div>
                                    <span className="loyalty-section-number">02</span>
                                    <h2>Qualifying visits</h2>
                                    <p>
                                        Decide which completed appointments
                                        count towards a reward.
                                    </p>
                                </div>
                            </div>

                            <div className="loyalty-field">
                                <label htmlFor="requiredVisits">
                                    Completed visits required
                                </label>

                                <div className="loyalty-number-input">
                                    <input
                                        id="requiredVisits"
                                        type="number"
                                        name="requiredVisits"
                                        className="form-control"
                                        min="1"
                                        step="1"
                                        value={formData.requiredVisits}
                                        onChange={handleChange}
                                        required
                                    />
                                    <span>visits</span>
                                </div>

                                <small>
                                    Customers earn a reward after this many
                                    qualifying completed appointments.
                                </small>
                            </div>

                            <div className="loyalty-field">
                                <label>Which services qualify?</label>

                                <div className="loyalty-choice-list">
                                    <label className="loyalty-choice">
                                        <input
                                            type="radio"
                                            name="qualificationType"
                                            value={QUALIFICATION_TYPES.ALL_SERVICES}
                                            checked={
                                                Number(formData.qualificationType) ===
                                                QUALIFICATION_TYPES.ALL_SERVICES
                                            }
                                            onChange={handleChange}
                                        />
                                        <span className="loyalty-choice-content">
                                            <strong>All services</strong>
                                            <small>
                                                Every completed appointment
                                                counts towards the reward.
                                            </small>
                                        </span>
                                        <i className="bi bi-check-circle-fill" />
                                    </label>

                                    <label className="loyalty-choice">
                                        <input
                                            type="radio"
                                            name="qualificationType"
                                            value={QUALIFICATION_TYPES.SELECTED_SERVICES}
                                            checked={
                                                Number(formData.qualificationType) ===
                                                QUALIFICATION_TYPES.SELECTED_SERVICES
                                            }
                                            onChange={handleChange}
                                        />
                                        <span className="loyalty-choice-content">
                                            <strong>Selected services</strong>
                                            <small>
                                                Only the services you choose
                                                will count.
                                            </small>
                                        </span>
                                        <i className="bi bi-check-circle-fill" />
                                    </label>
                                </div>
                            </div>

                            {Number(formData.qualificationType) ===
                                QUALIFICATION_TYPES.SELECTED_SERVICES && (
                                    <div className="loyalty-service-selection">
                                        <div className="loyalty-service-heading">
                                            <strong>Select qualifying services</strong>
                                            <span>
                                                {formData.qualifyingServiceIds.length}{' '}
                                                selected
                                            </span>
                                        </div>

                                        {services.length === 0 ? (
                                            <p className="loyalty-no-services">
                                                No active services found. Add services
                                                before configuring this option.
                                            </p>
                                        ) : (
                                            <div className="loyalty-service-list">
                                                {services.map(service => (
                                                    <label
                                                        className="loyalty-service-option"
                                                        key={service.id}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={formData.qualifyingServiceIds.includes(
                                                                service.id
                                                            )}
                                                            onChange={() =>
                                                                handleServiceToggle(
                                                                    service.id
                                                                )
                                                            }
                                                        />
                                                        <span>{service.name}</span>
                                                        <i className="bi bi-check-lg" />
                                                    </label>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                        </section>

                        {/* Reward */}
                        <section className="loyalty-card">
                            <div className="loyalty-card-heading">
                                <div>
                                    <span className="loyalty-section-number">03</span>
                                    <h2>Customer reward</h2>
                                    <p>
                                        Choose what customers receive when
                                        they reach the visit target.
                                    </p>
                                </div>
                            </div>

                            <div className="loyalty-field">
                                <label htmlFor="rewardType">Reward type</label>

                                <select
                                    id="rewardType"
                                    name="rewardType"
                                    className="form-select"
                                    value={formData.rewardType}
                                    onChange={handleChange}
                                >
                                    <option value={REWARD_TYPES.CUSTOM}>
                                        Custom reward
                                    </option>
                                    <option value={REWARD_TYPES.FREE_SERVICE}>
                                        Free service
                                    </option>
                                    <option value={REWARD_TYPES.PERCENTAGE}>
                                        Percentage discount
                                    </option>
                                    <option value={REWARD_TYPES.FIXED}>
                                        Fixed discount
                                    </option>
                                </select>
                            </div>

                            {Number(formData.rewardType) ===
                                REWARD_TYPES.FREE_SERVICE && (
                                    <div className="loyalty-field">
                                        <label htmlFor="rewardServiceId">
                                            Free service
                                        </label>

                                        <select
                                            id="rewardServiceId"
                                            name="rewardServiceId"
                                            className="form-select"
                                            value={formData.rewardServiceId}
                                            onChange={handleChange}
                                            required
                                        >
                                            <option value="">Choose a service</option>
                                            {services.map(service => (
                                                <option
                                                    key={service.id}
                                                    value={service.id}
                                                >
                                                    {service.name}
                                                </option>
                                            ))}
                                        </select>

                                        <small>
                                            The selected service will be given as
                                            the customer's reward.
                                        </small>
                                    </div>
                                )}

                            {[REWARD_TYPES.PERCENTAGE, REWARD_TYPES.FIXED].includes(
                                Number(formData.rewardType)
                            ) && (
                                    <div className="loyalty-field">
                                        <label htmlFor="rewardValue">
                                            {Number(formData.rewardType) ===
                                                REWARD_TYPES.PERCENTAGE
                                                ? 'Discount percentage'
                                                : 'Discount amount (R)'}
                                        </label>

                                        <div className="loyalty-number-input">
                                            <input
                                                id="rewardValue"
                                                type="number"
                                                name="rewardValue"
                                                className="form-control"
                                                min="0.01"
                                                max={
                                                    Number(formData.rewardType) ===
                                                        REWARD_TYPES.PERCENTAGE
                                                        ? 100
                                                        : undefined
                                                }
                                                step="0.01"
                                                value={formData.rewardValue}
                                                onChange={handleChange}
                                                required
                                            />
                                            <span>
                                                {Number(formData.rewardType) ===
                                                    REWARD_TYPES.PERCENTAGE
                                                    ? '%'
                                                    : 'ZAR'}
                                            </span>
                                        </div>
                                    </div>
                                )}

                            <div className="loyalty-field">
                                <label htmlFor="rewardDescription">
                                    Reward description
                                </label>
                                <textarea
                                    id="rewardDescription"
                                    name="rewardDescription"
                                    className="form-control"
                                    rows="3"
                                    maxLength={500}
                                    placeholder="e.g. Enjoy a complimentary haircut on us!"
                                    value={formData.rewardDescription}
                                    onChange={handleChange}
                                />
                                <small>
                                    This description can be shown to customers
                                    when they earn their reward.
                                </small>
                            </div>
                        </section>

                        {/* Expiry */}
                        <section className="loyalty-card">
                            <div className="loyalty-card-heading">
                                <div>
                                    <span className="loyalty-section-number">04</span>
                                    <h2>Reward expiry</h2>
                                    <p>
                                        Decide how long customers have to
                                        redeem their reward.
                                    </p>
                                </div>
                            </div>

                            <div className="loyalty-field">
                                <label htmlFor="expiryDays">
                                    Reward valid for
                                </label>

                                <div className="loyalty-number-input">
                                    <input
                                        id="expiryDays"
                                        type="number"
                                        name="expiryDays"
                                        className="form-control"
                                        min="1"
                                        step="1"
                                        placeholder="No expiry"
                                        value={formData.expiryDays}
                                        onChange={handleChange}
                                    />
                                    <span>days</span>
                                </div>

                                <small>
                                    Leave empty if rewards should never expire.
                                </small>
                            </div>
                        </section>

                        <div className="loyalty-save-row">
                            <button
                                type="submit"
                                className="loyalty-save-button"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" />
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-check2 me-2" />
                                        Save loyalty programme
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Preview */}
                    <aside className="loyalty-preview-column">
                        <div className="loyalty-preview-card">
                            <span className="loyalty-preview-label">
                                CUSTOMER PREVIEW
                            </span>

                            <div className="loyalty-preview-icon">
                                <i className="bi bi-award" />
                            </div>

                            <h3>{formData.name || 'Loyalty Rewards'}</h3>

                            <p className="loyalty-preview-description">
                                {formData.rewardDescription ||
                                    'Your loyalty reward will be displayed here.'}
                            </p>

                            <div className="loyalty-preview-progress">
                                <div className="loyalty-preview-progress-heading">
                                    <span>Visit target</span>
                                    <strong>
                                        {formData.requiredVisits || 0} visits
                                    </strong>
                                </div>

                                <div className="loyalty-preview-progress-track">
                                    <div
                                        className="loyalty-preview-progress-fill"
                                        style={{
                                            width: '100%'
                                        }}
                                    />
                                </div>

                                <small>
                                    Complete{' '}
                                    {formData.requiredVisits || 0} qualifying
                                    visits to unlock your reward.
                                </small>
                            </div>

                            <div className="loyalty-preview-reward">
                                <span>YOUR REWARD</span>

                                <strong>
                                    {Number(formData.rewardType) ===
                                        REWARD_TYPES.FREE_SERVICE
                                        ? services.find(
                                            service =>
                                                String(service.id) ===
                                                String(formData.rewardServiceId)
                                        )?.name || 'Free service'
                                        : Number(formData.rewardType) ===
                                            REWARD_TYPES.PERCENTAGE
                                            ? `${formData.rewardValue || 0}% discount`
                                            : Number(formData.rewardType) ===
                                                REWARD_TYPES.FIXED
                                                ? `R${formData.rewardValue || 0} discount`
                                                : 'Custom reward'}
                                </strong>
                            </div>

                            <div className="loyalty-preview-footer">
                                <i className="bi bi-stars" />
                                <span>
                                    {formData.expiryDays
                                        ? `Reward expires ${formData.expiryDays} days after it is earned.`
                                        : 'Your reward will not expire.'}
                                </span>
                            </div>
                        </div>

                        <div className="loyalty-info-card">
                            <div className="loyalty-info-icon">
                                <i className="bi bi-info-circle" />
                            </div>
                            <div>
                                <strong>How it works</strong>
                                <p>
                                    Only completed qualifying appointments
                                    count towards a customer's progress.
                                    Customers earn rewards automatically
                                    when they reach the required number of
                                    visits.
                                </p>
                            </div>
                        </div>
                    </aside>
                </div>
            </form>
        </div>
    );
}

export default LoyaltyProgram;
