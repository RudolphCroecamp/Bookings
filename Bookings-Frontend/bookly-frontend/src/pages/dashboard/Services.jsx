
import { useCallback, useEffect, useMemo, useState } from 'react';

import api from '../../api/axios';
import { useAuth } from '../../context/authContext';

import '../../styles/Service.css';

const EMPTY_SERVICE = {
    id: 0,
    name: '',
    description: '',
    price: '',
    durationMinutes: 30,
    isActive: true
};

function Services() {
    const { selectedBusiness } = useAuth();

    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingService, setEditingService] = useState(null);

    const [formData, setFormData] = useState(EMPTY_SERVICE);

    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const businessId = selectedBusiness?.businessId;

    // --------------------------------------------------
    // FETCH SERVICES
    // --------------------------------------------------

    const fetchServices = useCallback(async () => {
        if (!businessId) {
            setServices([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setErrorMessage('');

            const response = await api.get(
                `/business/${businessId}/services`
            );

            setServices(response.data || []);
        } catch (error) {
            console.error('Error fetching services:', error);

            const message =
                error.response?.data?.message ??
                error.response?.data;

            setErrorMessage(
                typeof message === 'string'
                    ? message
                    : 'Unable to load services. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, [businessId]);

    useEffect(() => {
        fetchServices();
    }, [fetchServices]);

    // --------------------------------------------------
    // SERVICE STATISTICS
    // --------------------------------------------------

    const activeServices = useMemo(
        () => services.filter(service => service.isActive),
        [services]
    );

    const inactiveServices = useMemo(
        () => services.filter(service => !service.isActive),
        [services]
    );

    // --------------------------------------------------
    // FORM HANDLING
    // --------------------------------------------------

    function handleInputChange(event) {
        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    }

    function openAddModal() {
        setEditingService(null);
        setFormData({ ...EMPTY_SERVICE });
        setErrorMessage('');
        setModalOpen(true);
    }

    function openEditModal(service) {
        setEditingService(service);

        setFormData({
            id: service.id,
            name: service.name,
            description: service.description || '',
            price: service.price,
            durationMinutes: service.durationMinutes,
            isActive: service.isActive
        });

        setErrorMessage('');
        setModalOpen(true);
    }

    function closeModal() {
        if (saving) return;

        setModalOpen(false);
        setEditingService(null);
        setFormData({ ...EMPTY_SERVICE });
        setErrorMessage('');
    }

    // --------------------------------------------------
    // SAVE SERVICE CHANGES
    // --------------------------------------------------

    async function handleSaveService(event) {
        event.preventDefault();

        setErrorMessage('');
        setSuccessMessage('');

        const name = formData.name.trim();
        const description = formData.description.trim();
        const price = Number(formData.price);
        const duration = Number(formData.durationMinutes);

        if (name.length < 2 || name.length > 100) {
            setErrorMessage('Service name must be between 2 and 100 characters.');
            return;
        }

        if (description.length < 2 || description.length > 250) {
            setErrorMessage('Description must be between 2 and 250 characters.');
            return;
        }

        if (!Number.isFinite(price) || price < 0) {
            setErrorMessage('Please enter a valid service price.');
            return;
        }

        if (!Number.isInteger(duration) || duration < 1) {
            setErrorMessage('Duration must be at least 1 minute.');
            return;
        }

        const updatedServices = services.map(service => ({
            id: service.id,
            name: service.name,
            description: service.description || '',
            price: Number(service.price),
            durationMinutes: service.durationMinutes,
            isActive: service.isActive
        }));

        const newService = {
            id: editingService ? editingService.id : 0,
            name,
            description,
            price,
            durationMinutes: duration,
            isActive: Boolean(formData.isActive)
        };

        if (editingService) {
            const index = updatedServices.findIndex(
                service => service.id === editingService.id
            );

            if (index !== -1) {
                updatedServices[index] = newService;
            }
        } else {
            updatedServices.push(newService);
        }

        try {
            setSaving(true);

            await api.put(
                `/business/${businessId}/services`,
                updatedServices
            );

            setModalOpen(false);
            setEditingService(null);

            setSuccessMessage(
                editingService
                    ? 'Service updated successfully.'
                    : 'Service added successfully.'
            );

            await fetchServices();
        } catch (error) {
            console.error('Error saving services:', error);

            const message =
                error.response?.data?.message ??
                error.response?.data;

            setErrorMessage(
                typeof message === 'string'
                    ? message
                    : 'Unable to save services. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    }

    // --------------------------------------------------
    // ACTIVATE / DEACTIVATE
    // --------------------------------------------------

    async function handleToggleService(service) {
        setErrorMessage('');
        setSuccessMessage('');

        const updatedServices = services.map(item => ({
            id: item.id,
            name: item.name,
            description: item.description || '',
            price: Number(item.price),
            durationMinutes: item.durationMinutes,
            isActive: item.id === service.id
                ? !item.isActive
                : item.isActive
        }));

        try {
            setSaving(true);

            await api.put(
                `/business/${businessId}/services`,
                updatedServices
            );

            setSuccessMessage(
                `${service.name} ${service.isActive ? 'deactivated' : 'activated'} successfully.`
            );

            await fetchServices();
        } catch (error) {
            console.error('Error updating service status:', error);

            const message =
                error.response?.data?.message ??
                error.response?.data;

            setErrorMessage(
                typeof message === 'string'
                    ? message
                    : 'Unable to update service status.'
            );
        } finally {
            setSaving(false);
        }
    }

    // --------------------------------------------------
    // FORMATTING
    // --------------------------------------------------

    function formatPrice(price) {
        return new Intl.NumberFormat('en-ZA', {
            style: 'currency',
            currency: 'ZAR',
            minimumFractionDigits: 2
        }).format(price);
    }

    function formatDuration(minutes) {
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;

        if (hours === 0) {
            return `${minutes} min`;
        }

        if (remainingMinutes === 0) {
            return `${hours} hr`;
        }

        return `${hours} hr ${remainingMinutes} min`;
    }

    // --------------------------------------------------
    // RENDER SERVICE CARD
    // --------------------------------------------------

    function renderServiceCard(service) {
        return (
            <article className="services-card" key={service.id}>
                <div className="services-card-top">
                    <div className="services-card-icon">
                        <span>
                            {service.name.charAt(0).toUpperCase()}
                        </span>
                    </div>

                    <span
                        className={`services-status ${
                            service.isActive ? 'active' : 'inactive'
                        }`}
                    >
                        <span className="services-status-dot" />
                        {service.isActive ? 'Active' : 'Inactive'}
                    </span>
                </div>

                <div className="services-card-content">
                    <h3>{service.name}</h3>

                    <p className="services-card-description">
                        {service.description || 'No description provided.'}
                    </p>
                </div>

                <div className="services-card-details">
                    <div>
                        <span className="services-detail-label">PRICE</span>
                        <strong>{formatPrice(service.price)}</strong>
                    </div>

                    <div>
                        <span className="services-detail-label">DURATION</span>
                        <strong>
                            {formatDuration(service.durationMinutes)}
                        </strong>
                    </div>
                </div>

                <div className="services-card-actions">
                    <button
                        type="button"
                        className="services-edit-button"
                        onClick={() => openEditModal(service)}
                        disabled={saving}
                    >
                        <i className="bi bi-pencil" />
                        Edit service
                    </button>

                    <button
                        type="button"
                        className={`services-toggle-button ${
                            service.isActive ? 'deactivate' : 'activate'
                        }`}
                        onClick={() => handleToggleService(service)}
                        disabled={saving}
                        title={service.isActive ? 'Deactivate service' : 'Activate service'}
                    >
                        {service.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                </div>
            </article>
        );
    }

    // --------------------------------------------------
    // MAIN PAGE
    // --------------------------------------------------

    if (!businessId) {
        return (
            <div className="services-page">
                <div className="services-empty-state">
                    <i className="bi bi-shop" />
                    <h2>No business selected</h2>
                    <p>Select a business to manage its services.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="services-page">

            {/* PAGE HEADER */}
            <div className="services-header">
                <div>
                    <span className="services-eyebrow">
                        BUSINESS MANAGEMENT
                    </span>

                    <h1>Services</h1>

                    <p>
                        Manage the services your customers can book.
                    </p>
                </div>

                <button
                    type="button"
                    className="services-add-button"
                    onClick={openAddModal}
                >
                    <i className="bi bi-plus-lg" />
                    Add service
                </button>
            </div>

            {/* NOTIFICATIONS */}
            {errorMessage && !modalOpen && (
                <div className="services-alert error">
                    <i className="bi bi-exclamation-circle" />
                    {errorMessage}
                    <button
                        type="button"
                        onClick={() => setErrorMessage('')}
                    >
                        <i className="bi bi-x-lg" />
                    </button>
                </div>
            )}

            {successMessage && (
                <div className="services-alert success">
                    <i className="bi bi-check-circle" />
                    {successMessage}
                    <button
                        type="button"
                        onClick={() => setSuccessMessage('')}
                    >
                        <i className="bi bi-x-lg" />
                    </button>
                </div>
            )}

            {/* STATISTICS */}
            <section className="services-stats">
                <div className="services-stat-card">
                    <div className="services-stat-icon">
                        <i className="bi bi-grid" />
                    </div>

                    <div>
                        <span>Total services</span>
                        <strong>{services.length}</strong>
                    </div>
                </div>

                <div className="services-stat-card">
                    <div className="services-stat-icon active-icon">
                        <i className="bi bi-check-circle" />
                    </div>

                    <div>
                        <span>Active services</span>
                        <strong>{activeServices.length}</strong>
                    </div>
                </div>

                <div className="services-stat-card">
                    <div className="services-stat-icon inactive-icon">
                        <i className="bi bi-pause-circle" />
                    </div>

                    <div>
                        <span>Inactive services</span>
                        <strong>{inactiveServices.length}</strong>
                    </div>
                </div>
            </section>

            {/* SERVICES LIST */}
            <section className="services-section">
                <div className="services-section-header">
                    <div>
                        <h2>Your services</h2>
                        <p>
                            Services configured for your business.
                        </p>
                    </div>

                    <span className="services-count">
                        {services.length} services
                    </span>
                </div>

                {loading ? (
                    <div className="services-loading">
                        <div className="services-spinner" />
                        <p>Loading services...</p>
                    </div>
                ) : services.length === 0 ? (
                    <div className="services-empty-state">
                        <div className="services-empty-icon">
                            <i className="bi bi-grid" />
                        </div>

                        <h3>No services yet</h3>

                        <p>
                            Add your first service to start accepting bookings.
                        </p>

                        <button
                            type="button"
                            className="services-add-button"
                            onClick={openAddModal}
                        >
                            <i className="bi bi-plus-lg" />
                            Add your first service
                        </button>
                    </div>
                ) : (
                    <div className="services-grid">
                        {services.map(renderServiceCard)}
                    </div>
                )}
            </section>

            {/* ADD / EDIT MODAL */}
            {modalOpen && (
                <div
                    className="services-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div
                        className="services-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="services-modal-title"
                    >
                        <div className="services-modal-header">
                            <div>
                                <span className="services-eyebrow">
                                    SERVICE DETAILS
                                </span>

                                <h2 id="services-modal-title">
                                    {editingService ? 'Edit service' : 'Add service'}
                                </h2>

                                <p>
                                    Enter the details of the service you offer.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="services-modal-close"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                <i className="bi bi-x-lg" />
                            </button>
                        </div>

                        <form
                            className="services-form"
                            onSubmit={handleSaveService}
                        >
                            {errorMessage && (
                                <div className="services-alert error">
                                    <i className="bi bi-exclamation-circle" />
                                    {errorMessage}
                                </div>
                            )}

                            <div className="services-form-group">
                                <label htmlFor="service-name">
                                    Service name
                                </label>

                                <input
                                    id="service-name"
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="e.g. Haircut"
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="services-form-group">
                                <label htmlFor="service-description">
                                    Description
                                </label>

                                <textarea
                                    id="service-description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Describe what is included in this service..."
                                    rows={3}
                                    maxLength={250}
                                    required
                                />

                                <span className="services-character-count">
                                    {formData.description.length}/250 characters
                                </span>
                            </div>

                            <div className="services-form-row">
                                <div className="services-form-group">
                                    <label htmlFor="service-price">
                                        Price (ZAR)
                                    </label>

                                    <div className="services-input-prefix">
                                        <span>R</span>

                                        <input
                                            id="service-price"
                                            type="number"
                                            name="price"
                                            value={formData.price}
                                            onChange={handleInputChange}
                                            placeholder="150.00"
                                            min="0"
                                            step="0.01"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="services-form-group">
                                    <label htmlFor="service-duration">
                                        Duration (minutes)
                                    </label>

                                    <input
                                        id="service-duration"
                                        type="number"
                                        name="durationMinutes"
                                        value={formData.durationMinutes}
                                        onChange={handleInputChange}
                                        placeholder="30"
                                        min="1"
                                        step="1"
                                        required
                                    />
                                </div>
                            </div>

                            <label className="services-active-toggle">
                                <div>
                                    <strong>Active service</strong>
                                    <span>
                                        Allow customers to book this service.
                                    </span>
                                </div>

                                <input
                                    type="checkbox"
                                    checked={Boolean(formData.isActive)}
                                    onChange={(event) => {
                                        setFormData(previous => ({
                                            ...previous,
                                            isActive: event.target.checked
                                        }));
                                    }}
                                />

                                <span className="services-toggle-slider" />
                            </label>

                            <div className="services-modal-actions">
                                <button
                                    type="button"
                                    className="services-cancel-button"
                                    onClick={closeModal}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="services-save-button"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <span className="services-button-spinner" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-check-lg" />
                                            {editingService
                                                ? 'Save changes'
                                                : 'Add service'}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Services;
