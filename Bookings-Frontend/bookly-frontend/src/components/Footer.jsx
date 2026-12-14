
import { Link } from 'react-router-dom';

function Footer() {
    return (
        <footer className="footer">
            <div className="container">

                <div className="row g-4 py-5">

                    <div className="col-md-6">
                        <Link to="/" className="footer-brand">
                            <i className="bi bi-calendar-check me-2"></i>
                            Bookly
                        </Link>

                        <p className="text-secondary mt-3">
                            Making appointment management simpler
                            for businesses of all sizes.
                        </p>
                    </div>

                    <div className="col-md-3">
                        <h6>Platform</h6>

                        <ul className="footer-links">
                            <li><a href="#features">Features</a></li>
                            <li>
                                <a href="#how-it-works">How it works</a>
                            </li>
                        </ul>
                    </div>

                    <div className="col-md-3">
                        <h6>Account</h6>

                        <ul className="footer-links">
                            <li><Link to="/login">Login</Link></li>
                            <li><Link to="/register">Register</Link></li>
                        </ul>
                    </div>

                </div>

                <hr />

                <div className="text-center py-3 small text-secondary">
                    © {new Date().getFullYear()} Bookly. All rights reserved.
                </div>

            </div>
        </footer>
    );
}

export default Footer;
