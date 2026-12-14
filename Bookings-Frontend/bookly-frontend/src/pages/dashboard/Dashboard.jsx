
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../context/authContext';
import api from '../../api/axios';

import '../../styles/Dashboard.css';

const statusNames = {
    0: 'pending',
    1: 'confirmed',
    2: 'cancelled',
    3: 'completed'
};

function getStatus(appointment) {
    const value = appointment?.status;

    if (typeof value === 'number') {
        return statusNames[value] || 'unknown';
    }

    return String(value ?? 'unknown').toLowerCase();
}

function Icon({ name, size = 18 }) {
    const paths = {
        calendar: (
            <>
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 10h18" />
            </>
        ),
        arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
        external: (
            <>
                <path d="M14 3h7v7" />
                <path d="M10 14 21 3" />
                <path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6" />
            </>
        ),
        clock: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
            </>
        ),
        check: <path d="m5 12 4 4L19 6" />,
        users: (
            <>
                <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="10" cy="7" r="4" />
                <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </>
        ),
        shop: (
            <>
                <path d="M3 10h18l-1.5-6h-15L3 10Z" />
                <path d="M5 10v10h14V10M9 20v-6h6v6" />
            </>
        ),
        pin: (
            <>
                <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
            </>
        ),
        phone: (
            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.7L7.1 10.3a16 16 0 0 0 6 6l1.9-1.9a2 2 0 0 1 1.7-.6l3 .5a2 2 0 0 1 1.3 2.6Z" />
        ),
        mail: (
            <>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
            </>
        ),
        briefcase: (
            <>
                <rect x="3" y="7" width="18" height="14" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
            </>
        ),
        trend: (
            <>
                <path d="m3 17 6-6 4 4 8-9" />
                <path d="M15 6h6v6" />
            </>
        ),
        plus: <path d="M12 5v14m-7-7h14" />
    };

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {paths[name] || paths.calendar}
        </svg>
    );
}

function initials(value) {
    if (!value) return 'B';

    return value
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0])
        .join('')
        .toUpperCase();
}

function formatDate(value, options = {}) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-ZA', options);
}

function formatTime(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleTimeString('en-ZA', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function Dashboard() {
    const {
        businesses,
        selectedBusiness,
        loading: authLoading
    } = useAuth();

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const businessId = selectedBusiness?.businessId;

    useEffect(() => {
        let active = true;

        async function loadAppointments() {
            if (!businessId) {
                setAppointments([]);
                setLoading(false);
                setError('');
                return;
            }

            try {
                setLoading(true);
                setError('');

                const response = await api.get(
                    `/appointment/${businessId}`
                );

                if (active) {
                    setAppointments(
                        Array.isArray(response.data) ? response.data : []
                    );
                }
            } catch (err) {
                console.error(err);

                if (active) {
                    setError('Appointments could not be loaded.');
                    setAppointments([]);
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        loadAppointments();

        return () => {
            active = false;
        };
    }, [businessId]);

    const businessName = selectedBusiness?.name || 'Your business';

    const today = new Date();

    const dateLabel = today.toLocaleDateString('en-ZA', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    const greeting = today.getHours() < 12
        ? 'Good morning'
        : today.getHours() < 18
            ? 'Good afternoon'
            : 'Good evening';

    const stats = useMemo(() => ({
        total: appointments.length,
        pending: appointments.filter(a => getStatus(a) === 'pending').length,
        confirmed: appointments.filter(a => getStatus(a) === 'confirmed').length,
        completed: appointments.filter(a => getStatus(a) === 'completed').length
    }), [appointments]);

    const weeklyActivity = useMemo(() => {
        const result = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setHours(0, 0, 0, 0);
            date.setDate(date.getDate() - i);

            const nextDay = new Date(date);
            nextDay.setDate(nextDay.getDate() + 1);

            const count = appointments.filter(item => {
                const start = new Date(item.startTime);

                return (
                    !Number.isNaN(start.getTime()) &&
                    start >= date &&
                    start < nextDay
                );
            }).length;

            result.push({
                key: date.toISOString(),
                day: date.toLocaleDateString('en-ZA', {
                    weekday: 'short'
                }),
                date: date.getDate(),
                count
            });
        }

        return result;
    }, [appointments]);

    const maxActivity = Math.max(
        1,
        ...weeklyActivity.map(day => day.count)
    );

    const weeklyTotal = weeklyActivity.reduce(
        (sum, day) => sum + day.count,
        0
    );

    const recentAppointments = useMemo(() => {
        return [...appointments]
            .sort((a, b) =>
                new Date(b.startTime) - new Date(a.startTime)
            )
            .slice(0, 6);
    }, [appointments]);

    const nextAppointment = useMemo(() => {
        const now = new Date();

        return appointments
            .filter(item => {
                const start = new Date(item.startTime);

                return (
                    start >= now &&
                    ['pending', 'confirmed'].includes(getStatus(item))
                );
            })
            .sort((a, b) =>
                new Date(a.startTime) - new Date(b.startTime)
            )[0] || null;
    }, [appointments]);

    const servicesCount = selectedBusiness?.services?.length ?? 0;

    if (authLoading && !selectedBusiness) {
        return (
            <div className="bookly-dashboard">
                <div className="dashboard-screen-loading">
                    <div className="loading-mark">b.</div>
                    <span>Preparing your workspace</span>
                </div>
            </div>
        );
    }

    if (!loading && businesses?.length === 0) {
        return (
            <div className="bookly-dashboard">
                <section className="dashboard-onboarding">
                    <span className="onboarding-kicker">YOUR NEXT CHAPTER</span>
                    <div className="onboarding-mark">b.</div>
                    <h1>Let's build your business workspace.</h1>
                    <p>
                        Set up your business on Bookly and start managing
                        appointments, services and customers in one place.
                    </p>
                    <Link to="/register_business" className="dashboard-action-button">
                        Register your business
                        <Icon name="arrow" size={17} />
                    </Link>
                </section>
            </div>
        );
    }

    if (!selectedBusiness) {
        return (
            <div className="bookly-dashboard">
                <section className="dashboard-onboarding">
                    <span className="onboarding-kicker">YOUR WORKSPACE</span>
                    <h1>Choose a business to continue.</h1>
                    <p>Select one of your businesses to view its activity.</p>
                    <Link to="/businesses" className="dashboard-action-button">
                        View businesses
                        <Icon name="arrow" size={17} />
                    </Link>
                </section>
            </div>
        );
    }

    return (
        <main className="bookly-dashboard">

            {/* Header */}
            <header className="dashboard-topline">
                <div>
                    <span className="dashboard-overline">OVERVIEW</span>
                    <h1>Your workspace<span>.</span></h1>
                    <p>A clear view of what's happening in your business.</p>
                </div>

                <div className="dashboard-today">
                    <span className="today-label">TODAY</span>
                    <strong>{dateLabel}</strong>
                </div>
            </header>

            {/* Welcome / business identity */}
            <section className="dashboard-command">

                <div className="command-copy">
                    <div className="command-greeting">
                        <span className="command-live-dot"></span>
                        {greeting}
                    </div>

                    <h2>
                        Make today<br />
                        <span>count.</span>
                    </h2>

                    <p>
                        Welcome back. Here's what is happening at
                        {' '}{businessName}.
                    </p>

                    <Link to="/appointments" className="command-link">
                        Open appointments
                        <Icon name="arrow" size={16} />
                    </Link>
                </div>

                <div className="command-business">
                    <div className="command-business-top">
                        <span>YOUR BUSINESS</span>
                        <span className="command-status">
                            <i></i> ACTIVE
                        </span>
                    </div>

                    <div className="business-heading">
                        <h3 className="business-heading-name">
                            {businessName}
                        </h3>

                        <div className="business-heading-location">
                            <i className="bi bi-geo-alt"></i>

                            <span>
                                {[
                                    selectedBusiness?.addressLine1,
                                    selectedBusiness?.city,
                                    selectedBusiness?.province,
                                    selectedBusiness?.country
                                ]
                                    .filter(Boolean)
                                    .join(', ') || 'Business location not set'}
                            </span>
                        </div>
                    </div>

                    <div className="command-business-bottom">
                        <span>BOOKLY WORKSPACE</span>
                        <Link to="/business">
                            Manage business <Icon name="external" size={13} />
                        </Link>
                    </div>

                    <div className="command-decoration" aria-hidden="true">
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                </div>

            </section>

            {/* Metrics strip */}
            <section className="dashboard-metrics">

                <div className="metrics-heading">
                    <span className="dashboard-overline">THE NUMBERS</span>
                    <h2>Business at a glance</h2>
                </div>

                <div className="metrics-row">

                    <div className="metric-item metric-main">
                        <span className="metric-label">Total appointments</span>
                        <strong>{loading ? '—' : stats.total}</strong>
                        <span className="metric-note">All time</span>
                    </div>

                    <div className="metric-item">
                        <span className="metric-label">Awaiting action</span>
                        <strong>{loading ? '—' : stats.pending}</strong>
                        <span className="metric-note">
                            <i className="metric-dot dot-amber"></i>
                            Pending
                        </span>
                    </div>

                    <div className="metric-item">
                        <span className="metric-label">On the calendar</span>
                        <strong>{loading ? '—' : stats.confirmed}</strong>
                        <span className="metric-note">
                            <i className="metric-dot dot-green"></i>
                            Confirmed
                        </span>
                    </div>

                    <div className="metric-item">
                        <span className="metric-label">Finished</span>
                        <strong>{loading ? '—' : stats.completed}</strong>
                        <span className="metric-note">
                            <i className="metric-dot dot-purple"></i>
                            Completed
                        </span>
                    </div>

                </div>
            </section>

            {/* Main working area */}
            <section className="dashboard-workspace-grid">

                {/* Activity chart */}
                <div className="dashboard-section activity-section">

                    <div className="section-heading">
                        <div>
                            <span className="dashboard-overline">YOUR MOMENTUM</span>
                            <h2>Appointment activity</h2>
                            <p>Bookings created for each day over the last week.</p>
                        </div>

                        <div className="section-icon">
                            <Icon name="trend" size={19} />
                        </div>
                    </div>

                    {loading ? (
                        <div className="dashboard-loading-inline">
                            Loading activity...
                        </div>
                    ) : (
                        <>
                            <div className="activity-total">
                                <strong>{weeklyTotal}</strong>
                                <span>appointments this week</span>
                            </div>

                            <div className="activity-graph">
                                <div className="graph-guides">
                                    <span></span>
                                    <span></span>
                                    <span></span>
                                </div>

                                <div className="graph-bars">
                                    {weeklyActivity.map((day, index) => {
                                        const height = day.count === 0
                                            ? 3
                                            : Math.max(
                                                (day.count / maxActivity) * 100,
                                                8
                                            );

                                        return (
                                            <div className="graph-day" key={day.key}>
                                                <div className="graph-bar-area">
                                                    <span className="graph-value">
                                                        {day.count}
                                                    </span>

                                                    <div
                                                        className={`graph-bar ${index === 6 ? 'graph-bar-current' : ''}`}
                                                        style={{ height: `${height}%` }}
                                                    ></div>
                                                </div>

                                                <span className="graph-day-name">
                                                    {day.day}
                                                </span>
                                                <span className="graph-date">
                                                    {day.date}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="graph-caption">
                                <span><i></i> Appointments</span>
                                <span>Last 7 days</span>
                            </div>
                        </>
                    )}

                </div>

                {/* Right column */}
                <div className="dashboard-side-stack">

                    <section className="dashboard-section next-section">
                        <div className="section-heading compact-heading">
                            <div>
                                <span className="dashboard-overline">UP NEXT</span>
                                <h2>Next appointment</h2>
                            </div>

                            <div className="section-icon">
                                <Icon name="clock" size={18} />
                            </div>
                        </div>

                        {loading ? (
                            <div className="dashboard-loading-inline">
                                Loading...
                            </div>
                        ) : nextAppointment ? (
                            <div className="next-appointment-content">
                                <div className="next-date-block">
                                    <strong>
                                        {formatDate(nextAppointment.startTime, {
                                            day: '2-digit'
                                        })}
                                    </strong>
                                    <span>
                                        {formatDate(nextAppointment.startTime, {
                                            month: 'short'
                                        }).toUpperCase()}
                                    </span>
                                </div>

                                <div className="next-details">
                                    <strong>
                                        {nextAppointment.customerName || 'Customer'}
                                    </strong>
                                    <span>
                                        <Icon name="clock" size={13} />
                                        {formatTime(nextAppointment.startTime)}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className="next-empty">
                                <span className="next-empty-mark">
                                    <Icon name="calendar" size={19} />
                                </span>
                                <p>No upcoming appointments.</p>
                            </div>
                        )}

                        <Link to="/appointments" className="section-footer-link">
                            View schedule <Icon name="arrow" size={15} />
                        </Link>
                    </section>

                    <section className="dashboard-section business-facts-section">
                        <div className="section-heading compact-heading">
                            <div>
                                <span className="dashboard-overline">AT YOUR FINGERTIPS</span>
                                <h2>Business details</h2>
                            </div>

                            <Link to="/business" className="small-edit-link">
                                Edit
                            </Link>
                        </div>

                        <div className="business-fact">
                            <span className="fact-icon"><Icon name="shop" size={15} /></span>
                            <div>
                                <span>Services</span>
                                <strong>{servicesCount}</strong>
                            </div>
                        </div>

                        <div className="business-fact">
                            <span className="fact-icon"><Icon name="phone" size={15} /></span>
                            <div>
                                <span>Phone</span>
                                <strong>{selectedBusiness.contactNumber || 'Not provided'}</strong>
                            </div>
                        </div>

                        <div className="business-fact">
                            <span className="fact-icon"><Icon name="mail" size={15} /></span>
                            <div>
                                <span>Email</span>
                                <strong>{selectedBusiness.contactEmail || 'Not provided'}</strong>
                            </div>
                        </div>
                    </section>

                </div>
            </section>

            {/* Recent appointments */}
            <section className="dashboard-section recent-section">

                <div className="section-heading recent-heading">
                    <div>
                        <span className="dashboard-overline">CUSTOMER ACTIVITY</span>
                        <h2>Recent appointments</h2>
                        <p>Your latest scheduled bookings in one place.</p>
                    </div>

                    <Link to="/appointments" className="all-appointments-link">
                        All appointments <Icon name="arrow" size={15} />
                    </Link>
                </div>

                {error && (
                    <div className="dashboard-error-message">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="dashboard-loading-inline">
                        Loading appointments...
                    </div>
                ) : recentAppointments.length === 0 ? (
                    <div className="recent-empty">
                        <div className="recent-empty-icon">
                            <Icon name="calendar" size={22} />
                        </div>
                        <h3>Your schedule is clear.</h3>
                        <p>New customer appointments will appear here.</p>
                    </div>
                ) : (
                    <div className="recent-table-wrap">
                        <table className="recent-table">
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Appointment date</th>
                                    <th>Time</th>
                                    <th>Contact</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentAppointments.map(appointment => {
                                    const status = getStatus(appointment);

                                    return (
                                        <tr key={appointment.id}>
                                            <td>
                                                <div className="table-customer">
                                                    <span className="table-avatar">
                                                        {initials(appointment.customerName)}
                                                    </span>
                                                    <strong>
                                                        {appointment.customerName || 'Unknown customer'}
                                                    </strong>
                                                </div>
                                            </td>

                                            <td>{formatDate(appointment.startTime, {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}</td>

                                            <td className="table-time">
                                                {formatTime(appointment.startTime)}
                                            </td>

                                            <td>{appointment.customerPhone || '—'}</td>

                                            <td>
                                                <span className={`table-status status-${status}`}>
                                                    <i></i>
                                                    {status}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

            </section>

            <footer className="dashboard-footer">
                <span>BOOKLY <i>®</i></span>
                <span>Made for better business days.</span>
            </footer>

        </main>
    );
}

export default Dashboard;
