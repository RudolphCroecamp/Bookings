import Navbar from '../components/Navbar';
import { Link } from 'react-router-dom';

function Home() {
    return (
        <>
            <Navbar />
            {/* HERO SECTION */}
            <section className="hero-section">
                <div className="container">
                    <div className="row align-items-center min-vh-75 py-5">

                        <div className="col-lg-6 py-5">

                            <span className="hero-badge">
                                <i className="bi bi-whatsapp me-2"></i>
                                Smarter appointment management
                            </span>

                            <h1 className="hero-title mt-4">
                                Your business.
                                <br />
                                Your bookings.
                                <br />
                                <span>Simplified.</span>
                            </h1>

                            <p className="hero-description mt-4">
                                Make managing appointments effortless.
                                Let your customers book through WhatsApp
                                while you focus on growing your business.
                            </p>

                            <div className="d-flex flex-wrap gap-3 mt-4">

                                <Link
                                    to="/register"
                                    className="btn btn-primary btn-lg px-4"
                                >
                                    Get Started
                                    <i className="bi bi-arrow-right ms-2"></i>
                                </Link>

                                <a
                                    href="#how-it-works"
                                    className="btn btn-outline-dark btn-lg px-4"
                                >
                                    Learn More
                                </a>

                            </div>

                            <div className="mt-4 text-secondary small">
                                <i className="bi bi-check-circle-fill text-success me-2"></i>
                                Simple setup. No complicated booking systems.
                            </div>

                        </div>

                        {/* DASHBOARD PREVIEW */}
                        <div className="col-lg-6 mt-5 mt-lg-0">

                            <div className="hero-preview">

                                <div className="preview-header">
                                    <div>
                                        <span className="text-secondary small">
                                            BUSINESS OVERVIEW
                                        </span>
                                        <h5 className="fw-bold mt-1">
                                            Good morning!
                                        </h5>
                                    </div>

                                    <div className="preview-avatar">
                                        <i className="bi bi-person"></i>
                                    </div>
                                </div>

                                <div className="row g-3 mt-2">

                                    <div className="col-6">
                                        <div className="preview-stat">
                                            <i className="bi bi-calendar-check text-primary"></i>
                                            <h3>24</h3>
                                            <span>Appointments</span>
                                        </div>
                                    </div>

                                    <div className="col-6">
                                        <div className="preview-stat">
                                            <i className="bi bi-clock text-warning"></i>
                                            <h3>5</h3>
                                            <span>Pending bookings</span>
                                        </div>
                                    </div>

                                </div>

                                <div className="preview-appointments mt-4">

                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h6 className="fw-bold mb-0">
                                            Upcoming appointments
                                        </h6>

                                        <span className="text-primary small">
                                            Today
                                        </span>
                                    </div>

                                    <div className="preview-booking">
                                        <div className="booking-time">
                                            09:00
                                        </div>

                                        <div className="flex-grow-1">
                                            <strong>Haircut</strong>
                                            <div className="small text-secondary">
                                                Customer appointment
                                            </div>
                                        </div>

                                        <span className="status-confirmed">
                                            Confirmed
                                        </span>
                                    </div>

                                    <div className="preview-booking">
                                        <div className="booking-time">
                                            10:30
                                        </div>

                                        <div className="flex-grow-1">
                                            <strong>Consultation</strong>
                                            <div className="small text-secondary">
                                                Customer appointment
                                            </div>
                                        </div>

                                        <span className="status-pending">
                                            Pending
                                        </span>
                                    </div>

                                    <div className="preview-booking">
                                        <div className="booking-time">
                                            12:00
                                        </div>

                                        <div className="flex-grow-1">
                                            <strong>Hair styling</strong>
                                            <div className="small text-secondary">
                                                Customer appointment
                                            </div>
                                        </div>

                                        <span className="status-confirmed">
                                            Confirmed
                                        </span>
                                    </div>

                                </div>

                                <div className="preview-whatsapp mt-4">
                                    <i className="bi bi-whatsapp fs-4"></i>
                                    <div>
                                        <strong>WhatsApp bookings</strong>
                                        <div className="small">
                                            Your customers book with ease.
                                        </div>
                                    </div>
                                </div>

                            </div>

                        </div>

                    </div>
                </div>
            </section>


            {/* FEATURES SECTION */}
            <section className="section-padding" id="features">
                <div className="container">

                    <div className="text-center section-heading">
                        <span className="section-label">
                            WHY BOOKLY?
                        </span>

                        <h2>
                            Everything your business needs
                        </h2>

                        <p>
                            Spend less time managing appointments and
                            more time doing what you do best.
                        </p>
                    </div>

                    <div className="row g-4 mt-4">

                        <div className="col-md-4">
                            <div className="feature-card h-100">
                                <div className="feature-icon icon-blue">
                                    <i className="bi bi-whatsapp"></i>
                                </div>

                                <h5>WhatsApp bookings</h5>

                                <p>
                                    Allow customers to book appointments
                                    directly through WhatsApp without
                                    creating an account.
                                </p>
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className="feature-card h-100">
                                <div className="feature-icon icon-purple">
                                    <i className="bi bi-calendar-week"></i>
                                </div>

                                <h5>Appointment management</h5>

                                <p>
                                    View upcoming appointments, confirm
                                    bookings and manage your business
                                    schedule from one dashboard.
                                </p>
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className="feature-card h-100">
                                <div className="feature-icon icon-green">
                                    <i className="bi bi-gear"></i>
                                </div>

                                <h5>Business management</h5>

                                <p>
                                    Configure your services, operating
                                    hours and availability to suit the
                                    way your business works.
                                </p>
                            </div>
                        </div>

                    </div>
                </div>
            </section>


            {/* HOW IT WORKS */}
            <section className="how-section section-padding" id="how-it-works">
                <div className="container">

                    <div className="text-center section-heading">
                        <span className="section-label">
                            GET STARTED
                        </span>

                        <h2>
                            Up and running in three simple steps
                        </h2>

                        <p>
                            Getting your business ready for online
                            appointment bookings has never been easier.
                        </p>
                    </div>

                    <div className="row g-4 mt-4">

                        <div className="col-md-4">
                            <div className="step-card">
                                <span className="step-number">01</span>

                                <i className="bi bi-building step-icon"></i>

                                <h5>Register your business</h5>

                                <p>
                                    Create your account and add your
                                    business information, services and
                                    operating hours.
                                </p>
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className="step-card">
                                <span className="step-number">02</span>

                                <i className="bi bi-whatsapp step-icon"></i>

                                <h5>Connect WhatsApp</h5>

                                <p>
                                    Set up your WhatsApp integration so
                                    customers can interact with your
                                    business and request bookings.
                                </p>
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className="step-card">
                                <span className="step-number">03</span>

                                <i className="bi bi-calendar-check step-icon"></i>

                                <h5>Start receiving bookings</h5>

                                <p>
                                    Customers choose available times
                                    through WhatsApp while you manage
                                    appointments from your dashboard.
                                </p>
                            </div>
                        </div>

                    </div>

                </div>
            </section>


            {/* CALL TO ACTION */}
            <section className="cta-section">
                <div className="container text-center">

                    <h2>
                        Ready to simplify your bookings?
                    </h2>

                    <p>
                        Start managing your appointments the smarter way.
                    </p>

                    <Link
                        to="/register"
                        className="btn btn-light btn-lg px-5 mt-3"
                    >
                        Create Your Business Account
                        <i className="bi bi-arrow-right ms-2"></i>
                    </Link>

                </div>
            </section>

        </>
    );
}

export default Home;
