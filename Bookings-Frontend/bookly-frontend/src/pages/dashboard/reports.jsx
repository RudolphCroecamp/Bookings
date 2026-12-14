
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/authContext.jsx';
import api from '../../api/axios.js';
import '../../styles/Reports.css';

const MONTHS = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' }
];

const currentDate = new Date();

function getErrorMessage(error) {
    return error.response?.data?.message
        || error.response?.data?.title
        || 'Unable to load business reports. Please try again.';
}

function StatCard({ label, value, description }) {
    return (
        <div className="report-stat-card">
            <span className="report-stat-label">{label}</span>
            <strong className="report-stat-value">
                {Number(value || 0).toLocaleString()}
            </strong>
            <span className="report-stat-description">{description}</span>
        </div>
    );
}

function Reports() {
    const { selectedBusiness } = useAuth();

    const [year, setYear] = useState(currentDate.getFullYear());
    const [month, setMonth] = useState(String(currentDate.getMonth() + 1));

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const businessId = selectedBusiness?.businessId;

    const years = useMemo(() => {
        const currentYear = currentDate.getFullYear();

        return Array.from(
            { length: 6 },
            (_, index) => currentYear - index
        );
    }, []);

    useEffect(() => {
        if (!businessId) {
            setLoading(false);
            setReport(null);
            return;
        }

        let cancelled = false;

        async function fetchReport() {
            try {
                setLoading(true);
                setError('');

                const params = { year };

                if (month !== 'all') {
                    params.month = Number(month);
                }

                const response = await api.get(
                    `/analytics/${businessId}/overview`,
                    { params }
                );

                if (!cancelled) {
                    setReport(response.data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(getErrorMessage(err));
                    setReport(null);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchReport();

        return () => {
            cancelled = true;
        };
    }, [businessId, year, month]);

    const trends = report?.bookingTrends ?? [];
    const services = report?.popularServices ?? [];

    const maxTrendBookings = Math.max(
        1,
        ...trends.map(item => item.totalBookings)
    );

    const totalSourceBookings =
        (report?.websiteBookings ?? 0) +
        (report?.whatsAppBookings ?? 0);

    const websitePercentage = totalSourceBookings > 0
        ? (report.websiteBookings / totalSourceBookings) * 100
        : 0;

    const whatsappPercentage = totalSourceBookings > 0
        ? (report.whatsAppBookings / totalSourceBookings) * 100
        : 0;

    const selectedMonthLabel = month === 'all'
        ? 'Full year'
        : MONTHS.find(item => item.value === Number(month))?.label;

    if (!businessId) {
        return (
            <div className="bookly-reports">
                <div className="reports-empty-state">
                    <h3>No business selected</h3>
                    <p>Select a business to view its reports.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bookly-reports">
            <div className="reports-header">
                <div>
                    <span className="reports-eyebrow">BUSINESS PERFORMANCE</span>
                    <h1>Reports & Analytics</h1>
                    <p>
                        Understand your bookings, customers and business activity.
                    </p>
                </div>

                <div className="reports-filters">
                    <div className="report-filter">
                        <label htmlFor="report-month">Period</label>
                        <select
                            id="report-month"
                            value={month}
                            onChange={event => setMonth(event.target.value)}
                        >
                            <option value="all">Full year</option>
                            {MONTHS.map(item => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="report-filter">
                        <label htmlFor="report-year">Year</label>
                        <select
                            id="report-year"
                            value={year}
                            onChange={event => setYear(Number(event.target.value))}
                        >
                            {years.map(item => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {error && (
                <div className="reports-error">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="reports-loading">
                    <div className="spinner-border" role="status" />
                    <span>Loading reports...</span>
                </div>
            ) : report ? (
                <>
                    <div className="reports-period-label">
                        Showing data for {selectedMonthLabel} {year}
                    </div>

                    <div className="reports-stat-grid">
                        <StatCard
                            label="Total bookings"
                            value={report.totalBookings}
                            description="All appointment statuses"
                        />

                        <StatCard
                            label="Completed visits"
                            value={report.completedAppointments}
                            description="Successfully completed"
                        />

                        <StatCard
                            label="Unique customers"
                            value={report.uniqueCustomers}
                            description="Customers with completed visits"
                        />

                        <StatCard
                            label="Returning customers"
                            value={report.returningCustomers}
                            description="Customers who visited before"
                        />
                    </div>

                    <div className="reports-main-grid">
                        <section className="report-panel report-trends-panel">
                            <div className="report-panel-header">
                                <div>
                                    <h2>Booking activity</h2>
                                    <p>Bookings throughout the selected period</p>
                                </div>
                                <span className="report-panel-total">
                                    {report.totalBookings} bookings
                                </span>
                            </div>

                            {trends.length > 0 ? (
                                <div className="report-chart-scroll">
                                    <div className="report-bar-chart">
                                        {trends.map((item, index) => (
                                            <div
                                                className="report-bar-column"
                                                key={`${item.periodStart}-${index}`}
                                                title={`${item.label}: ${item.totalBookings} bookings`}
                                            >
                                                <span className="report-bar-value">
                                                    {item.totalBookings || ''}
                                                </span>

                                                <div className="report-bar-track">
                                                    <div
                                                        className="report-bar"
                                                        style={{
                                                            height: `${Math.max(
                                                                item.totalBookings > 0 ? 5 : 0,
                                                                (item.totalBookings / maxTrendBookings) * 100
                                                            )}%`
                                                        }}
                                                    />
                                                </div>

                                                <span className="report-bar-label">
                                                    {item.label}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="reports-no-data">
                                    No booking activity for this period.
                                </div>
                            )}
                        </section>

                        <section className="report-panel">
                            <div className="report-panel-header">
                                <div>
                                    <h2>Booking sources</h2>
                                    <p>Where your bookings come from</p>
                                </div>
                            </div>

                            <div className="source-total">
                                {totalSourceBookings.toLocaleString()}
                                <span>Total bookings</span>
                            </div>

                            <div className="source-progress">
                                <div
                                    className="source-progress-whatsapp"
                                    style={{ width: `${whatsappPercentage}%` }}
                                />
                                <div
                                    className="source-progress-website"
                                    style={{ width: `${websitePercentage}%` }}
                                />
                            </div>

                            <div className="source-legend">
                                <div>
                                    <span className="source-dot whatsapp-dot" />
                                    <span>WhatsApp</span>
                                    <strong>{report.whatsAppBookings}</strong>
                                </div>

                                <div>
                                    <span className="source-dot website-dot" />
                                    <span>Website</span>
                                    <strong>{report.websiteBookings}</strong>
                                </div>
                            </div>
                        </section>
                    </div>

                    <div className="reports-main-grid">
                        <section className="report-panel">
                            <div className="report-panel-header">
                                <div>
                                    <h2>Appointment status</h2>
                                    <p>Breakdown of all bookings</p>
                                </div>
                            </div>

                            {[
                                {
                                    label: 'Completed',
                                    value: report.completedAppointments,
                                    className: 'status-completed'
                                },
                                {
                                    label: 'Confirmed',
                                    value: report.confirmedAppointments,
                                    className: 'status-confirmed'
                                },
                                {
                                    label: 'Pending',
                                    value: report.pendingAppointments,
                                    className: 'status-pending'
                                },
                                {
                                    label: 'Cancelled',
                                    value: report.cancelledAppointments,
                                    className: 'status-cancelled'
                                }
                            ].map(item => {
                                const percentage = report.totalBookings > 0
                                    ? (item.value / report.totalBookings) * 100
                                    : 0;

                                return (
                                    <div className="status-row" key={item.label}>
                                        <div className="status-row-heading">
                                            <span>{item.label}</span>
                                            <strong>{item.value}</strong>
                                        </div>

                                        <div className="status-track">
                                            <div
                                                className={`status-fill ${item.className}`}
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </section>

                        <section className="report-panel">
                            <div className="report-panel-header">
                                <div>
                                    <h2>Customer activity</h2>
                                    <p>Customer retention during this period</p>
                                </div>
                            </div>

                            <div className="customer-stat-row">
                                <span>New customers</span>
                                <strong>{report.newCustomers}</strong>
                            </div>

                            <div className="customer-stat-row">
                                <span>Returning customers</span>
                                <strong>{report.returningCustomers}</strong>
                            </div>

                            <div className="customer-stat-row">
                                <span>Total unique customers</span>
                                <strong>{report.uniqueCustomers}</strong>
                            </div>

                            <p className="report-footnote">
                                Customer statistics are based on completed appointments
                                and normalised phone numbers.
                            </p>
                        </section>
                    </div>

                    <section className="report-panel report-services-panel">
                        <div className="report-panel-header">
                            <div>
                                <h2>Popular services</h2>
                                <p>Your most frequently booked services</p>
                            </div>
                        </div>

                        {services.length > 0 ? (
                            <div className="report-table-wrapper">
                                <table className="reports-table">
                                    <thead>
                                        <tr>
                                            <th>Service</th>
                                            <th>Total bookings</th>
                                            <th>Completed</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {services.map((service, index) => (
                                            <tr key={`${service.serviceId}-${index}`}>
                                                <td>
                                                    <span className="service-name">
                                                        {service.serviceName}
                                                    </span>
                                                </td>
                                                <td>{service.totalBookings}</td>
                                                <td>{service.completedAppointments}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="reports-no-data">
                                No service bookings for this period.
                            </div>
                        )}
                    </section>
                </>
            ) : !error ? (
                <div className="reports-empty-state">
                    <h3>No report available</h3>
                    <p>There is no report data to display.</p>
                </div>
            ) : null}
        </div>
    );
}

export default Reports;
