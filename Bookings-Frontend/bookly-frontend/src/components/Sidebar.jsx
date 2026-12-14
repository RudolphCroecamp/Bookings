
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/authContext';
import '../styles/Sidebar.css';

function Sidebar() {
    const {
        businesses = [],
        selectedBusiness,
        selectBusiness,
        logout
    } = useAuth();

    const navigate = useNavigate();
    const [expanded, setExpanded] = useState(true);

    async function handleLogout() {
        await logout();
        navigate('/login');
    }

    function handleBusinessChange(e) {
        selectBusiness(e.target.value);
    }

    const Allbusinesses = [
        { label: 'Businesses', path: '/businesses', icon: 'bi-briefcase' },
    ]

    const mainMenu = [
        { label: 'Dashboard', path: '/dashboard', icon: 'bi-grid-1x2' },
        { label: 'Appointments', path: '/appointments', icon: 'bi-calendar-check' },
        // { label: 'Customers', path: '/Customers', icon: 'bi-people' },
        { label: 'Reports', path: '/reports', icon: 'bi-bar-chart' }
    ];

    const businessMenu = [
        { label: 'Business profile', path: '/business', icon: 'bi-shop' },
        { label: 'Operating hours', path: '/operating-hours', icon: 'bi-clock' },
        { label: 'Services', path: '/services', icon: 'bi-list-check' },
        { label: 'Loyaty', path: '/loyalty-program', icon: 'bi bi-award' },
    ];

    function renderLinks(items) {
        return items.map((item) => (
            <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/dashboard'}
                title={!expanded ? item.label : undefined}
                className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'active' : ''}`
                }
            >
                <i className={`bi ${item.icon} sidebar-link-icon`} />
                <span className="sidebar-link-label">{item.label}</span>
                <i className="bi bi-arrow-up-right sidebar-link-arrow" />
            </NavLink>
        ));
    }

    return (
        <aside className={`bookly-sidebar ${expanded ? 'sidebar-expanded' : 'sidebar-collapsed'}`}>

            {/* Brand */}
            <div className="sidebar-top">
                <div className="sidebar-brand">
                    <div className="sidebar-brand-icon">
                        <i className="bi bi-calendar2-check" />
                    </div>

                    <span className="sidebar-brand-name">Bookly</span>
                </div>

                <button
                    type="button"
                    className="sidebar-toggle"
                    onClick={() => setExpanded(!expanded)}
                    title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
                    aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
                >
                    <i className={`bi ${expanded ? 'bi-layout-sidebar-inset' : 'bi-layout-sidebar'}`} />
                </button>
            </div>

            {/* Business selector */}
            <div className="sidebar-business-section">
                <span className="sidebar-section-label">YOUR BUSINESS</span>

                <div className="sidebar-business-card">
                    <div className="sidebar-business-icon">
                        <i className="bi bi-shop" />
                    </div>

                    <div className="sidebar-business-content">
                        <span className="sidebar-business-caption">CURRENT BUSINESS</span>

                        <select
                            value={selectedBusiness?.businessId || ''}
                            onChange={handleBusinessChange}
                            disabled={businesses.length === 0}
                            aria-label="Select business"
                        >
                            {businesses.length === 0 ? (
                                <option value="">No business selected</option>
                            ) : (
                                businesses.map((business) => (
                                    <option
                                        key={business.businessId}
                                        value={business.businessId}
                                    >
                                        {business.name}
                                    </option>
                                ))
                            )}
                        </select>

                        <button
                            type="button"
                            className="sidebar-switch-business"
                            onClick={() => navigate('/businesses')}
                        >
                            Switch or add business
                            <i className="bi bi-arrow-right" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Main navigation */}
            <nav className="sidebar-navigation">
                <div className="sidebar-nav-group">
                    <span className="sidebar-section-label">Businesses</span>
                    {renderLinks(Allbusinesses)}
                </div>

                <div className="sidebar-nav-group">
                    <span className="sidebar-section-label">MAIN MENU</span>
                    {renderLinks(mainMenu)}
                </div>

                <div className="sidebar-nav-group">
                    <span className="sidebar-section-label">MANAGE BUSINESS</span>
                    {renderLinks(businessMenu)}
                </div>

                <div className="sidebar-nav-group">
                    <span className="sidebar-section-label">PREFERENCES</span>

                    <NavLink
                        to="/settings"
                        title={!expanded ? 'Settings' : undefined}
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <i className="bi bi-gear sidebar-link-icon" />
                        <span className="sidebar-link-label">Settings</span>
                        <i className="bi bi-arrow-up-right sidebar-link-arrow" />
                    </NavLink>
                </div>
            </nav>

            {/* Footer */}
            <div className="sidebar-footer">
                <div className="sidebar-footer-card">
                    <div className="sidebar-footer-icon">
                        <i className="bi bi-stars" />
                    </div>

                    <div className="sidebar-footer-content">
                        <strong>Business owner</strong>
                        <span>Manage with ease.</span>
                    </div>
                </div>

                <button
                    type="button"
                    className="sidebar-logout"
                    onClick={handleLogout}
                    title={!expanded ? 'Sign out' : undefined}
                >
                    <i className="bi bi-box-arrow-left sidebar-link-icon" />
                    <span className="sidebar-link-label">Sign out</span>
                </button>

                <div className="sidebar-bottom-label">
                    BOOKLY BUSINESS DASHBOARD
                </div>
            </div>
        </aside>
    );
}

export default Sidebar;
