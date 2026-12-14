
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import '../../styles/Businesses.css';

import WhatsAppSignup from "../../components/WhatsApp/WhatsAppSignup";

function Businesses() {
    const {
        businesses = [],
        selectedBusiness,
        selectBusiness,
        fetchBusinesses
    } = useAuth();

    useEffect(() => {
        fetchBusinesses();
    }, []);

    const isSelected = (business) =>
        selectedBusiness?.businessId === business.businessId;

    return (
        <div className="businesses-page">

            {/* <WhatsAppSignup
                onSignupComplete={(signupData) => {
                    console.log("WhatsApp signup completed:", {
                        wabaId: signupData.wabaId,
                        phoneNumberId: signupData.phoneNumberId,
                        businessId: signupData.businessId,
                        event: signupData.event
                    });

                    // We will send signupData.code to our backend
                    // in the next step.
                }}
            /> */}

            {/* PAGE HEADER */}
            <div className="businesses-header">
                <div>
                    <div className="businesses-eyebrow">
                        BUSINESS MANAGEMENT
                    </div>

                    <h1>My Businesses</h1>

                    <p>
                        Manage your businesses and switch between
                        their appointment dashboards.
                    </p>
                </div>

                <Link
                    to="/register_business"
                    className="businesses-add-btn"
                >
                    <i className="bi bi-plus-lg"></i>
                    Add business
                </Link>
            </div>

            {/* SUMMARY */}
            <div className="businesses-summary">
                <div className="businesses-summary-icon">
                    <i className="bi bi-buildings"></i>
                </div>

                <div>
                    <span>Your businesses</span>
                    <strong>{businesses.length}</strong>
                </div>

                <div className="businesses-summary-divider"></div>

                <div className="businesses-summary-info">
                    <span>Currently selected</span>
                    <strong>
                        {selectedBusiness?.name || 'None selected'}
                    </strong>
                </div>
            </div>

            {/* BUSINESS LIST */}
            {businesses.length === 0 ? (
                <div className="businesses-empty">
                    <div className="businesses-empty-icon">
                        <i className="bi bi-shop"></i>
                    </div>

                    <h2>No businesses registered yet</h2>

                    <p>
                        Get started by registering your first business.
                        Once registered, you can manage appointments,
                        services and operating hours from your dashboard.
                    </p>

                    <Link
                        to="/register_business"
                        className="businesses-add-btn"
                    >
                        <i className="bi bi-plus-lg"></i>
                        Register your first business
                    </Link>
                </div>
            ) : (
                <>
                    <div className="businesses-section-heading">
                        <div>
                            <h2>All businesses</h2>
                            <p>
                                Select a business to manage its bookings.
                            </p>
                        </div>

                        <span>
                            {businesses.length} registered
                        </span>
                    </div>

                    <div className="businesses-grid">
                        {businesses.map((business) => {
                            const selected = isSelected(business);

                            return (
                                <article
                                    className={`business-card ${selected ? 'selected' : ''}`}
                                    key={business.businessId}
                                >
                                    <div className="business-card-top">
                                        <div className="business-card-icon">
                                            <i className="bi bi-shop"></i>
                                        </div>

                                        {selected ? (
                                            <span className="business-selected">
                                                <i className="bi bi-check-circle-fill"></i>
                                                Active
                                            </span>
                                        ) : (
                                            <span className="business-inactive">
                                                Available
                                            </span>
                                        )}
                                    </div>

                                    <div className="business-card-content">
                                        <h3>{business.name}</h3>

                                        <div className="business-location">
                                            <i className="bi bi-geo-alt"></i>
                                            {[
                                                business.city,
                                                business.province
                                            ].filter(Boolean).join(', ') || 'Location not provided'}
                                        </div>

                                        <p>
                                            {business.description ||
                                                'No business description has been added yet.'}
                                        </p>
                                    </div>

                                    <div className="business-card-details">
                                        <div>
                                            <i className="bi bi-telephone"></i>
                                            <span>
                                                {business.contactNumber || 'No phone number'}
                                            </span>
                                        </div>

                                        <div>
                                            <i className="bi bi-envelope"></i>
                                            <span>
                                                {business.contactEmail || 'No email address'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="business-card-actions">
                                        <button
                                            type="button"
                                            className={`business-select-btn ${selected ? 'is-selected' : ''}`}
                                            onClick={() =>
                                                selectBusiness(business.businessId)
                                            }
                                            disabled={selected}
                                        >
                                            {selected ? (
                                                <>
                                                    <i className="bi bi-check-lg"></i>
                                                    Currently selected
                                                </>
                                            ) : (
                                                <>
                                                    Select business
                                                    <i className="bi bi-arrow-right"></i>
                                                </>
                                            )}
                                        </button>

                                        <Link
                                            to="/business"
                                            className="business-settings-btn"
                                            title="Business settings"
                                            aria-label={`Manage ${business.name}`}
                                            onClick={() =>
                                                selectBusiness(business.businessId)
                                            }
                                        >
                                            <i className="bi bi-gear"></i>
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}

export default Businesses;
