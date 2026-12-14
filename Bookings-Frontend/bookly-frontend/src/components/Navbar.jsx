
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import '../styles/Navbar.css';

function Navbar({ authenticated = false }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();

    // Close the mobile menu whenever the user changes page.
    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname, location.hash]);

    return (
        <nav className="bookly-navbar">
            <div className="bookly-navbar-container">

                <Link to="/home" className="bookly-navbar-brand">
                    <span className="bookly-navbar-icon">
                        <i className="bi bi-calendar-check"></i>
                    </span>
                    <span>Bookly</span>
                </Link>

                <button
                    type="button"
                    className={`bookly-navbar-toggle ${menuOpen ? 'is-open' : ''}`}
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Toggle navigation"
                    aria-expanded={menuOpen}
                >
                    <span></span>
                    <span></span>
                    <span></span>
                </button>

                <div className={`bookly-navbar-content ${menuOpen ? 'is-open' : ''}`}>

                    {!authenticated && (
                        <div className="bookly-navbar-links">
                            <NavLink
                                to="/home"
                                end
                                className={({ isActive }) =>
                                    `bookly-nav-link ${isActive ? 'active' : ''}`
                                }
                            >
                                Home
                            </NavLink>

                            <a
                                href="/home#features"
                                className="bookly-nav-link"
                                onClick={() => setMenuOpen(false)}
                            >
                                Features
                            </a>

                            <a
                                href="/home#how-it-works"
                                className="bookly-nav-link"
                                onClick={() => setMenuOpen(false)}
                            >
                                How it works
                            </a>
                        </div>
                    )}

                    <div className="bookly-navbar-actions">
                        {authenticated ? (
                            <Link
                                to="/dashboard"
                                className="bookly-navbar-button bookly-navbar-button-primary"
                            >
                                Back to Dashboard
                                <i className="bi bi-arrow-right"></i>
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="bookly-navbar-button bookly-navbar-button-secondary"
                                >
                                    Log in
                                </Link>

                                <Link
                                    to="/register"
                                    className="bookly-navbar-button bookly-navbar-button-primary"
                                >
                                    Get Started
                                    <i className="bi bi-arrow-up-right"></i>
                                </Link>
                            </>
                        )}
                    </div>

                </div>
            </div>
        </nav>
    );
}

export default Navbar;
