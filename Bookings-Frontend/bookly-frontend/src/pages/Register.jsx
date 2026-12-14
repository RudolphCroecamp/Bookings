
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Navbar from '../components/Navbar';

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        if (formData.password.length < 8) {
            setError('Password must be at least 8 characters long.');
            return;
        }

        try {
            setLoading(true);

            const response = await api.post('/auth/register', {
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                email: formData.email.trim(),
                password: formData.password
            });

            // Keep the access token available for subsequent API requests.
            api.defaults.headers.common.Authorization =
                `Bearer ${response.data.accessToken}`;

            navigate('/login');

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to create your account. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Navbar />


            <div className="auth-page register-page">
                <div className="container py-5">
                    <div className="row justify-content-center">
                        <div className="col-12 col-md-8 col-lg-5">

                            <div className="text-center mb-4">
                                <Link to="/" className="text-decoration-none">
                                    <h2 className="fw-bold text-primary">Bookly</h2>
                                </Link>

                                <h3 className="fw-bold mt-4">
                                    Create your account
                                </h3>

                                <p className="text-muted">
                                    Get started with Bookly today.
                                </p>
                            </div>

                            <div className="auth-card">

                                {error && (
                                    <div className="alert alert-danger">
                                        {error}
                                    </div>
                                )}

                                <form onSubmit={handleSubmit}>

                                    <div className="row">
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">
                                                First name
                                            </label>

                                            <input
                                                type="text"
                                                name="firstName"
                                                className="form-control"
                                                placeholder="John"
                                                value={formData.firstName}
                                                onChange={handleChange}
                                                maxLength={50}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">
                                                Surname
                                            </label>

                                            <input
                                                type="text"
                                                name="lastName"
                                                className="form-control"
                                                placeholder="Smith"
                                                value={formData.lastName}
                                                onChange={handleChange}
                                                maxLength={50}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Email address
                                        </label>

                                        <input
                                            type="email"
                                            name="email"
                                            className="form-control"
                                            placeholder="john@example.com"
                                            value={formData.email}
                                            onChange={handleChange}
                                            maxLength={100}
                                            required
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Password
                                        </label>

                                        <div className="input-group">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                name="password"
                                                className="form-control"
                                                placeholder="At least 8 characters"
                                                value={formData.password}
                                                onChange={handleChange}
                                                minLength={8}
                                                maxLength={128}
                                                required
                                            />

                                            <button
                                                type="button"
                                                className="btn btn-outline-secondary"
                                                onClick={() => setShowPassword(!showPassword)}
                                            >
                                                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label">
                                            Confirm password
                                        </label>

                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            name="confirmPassword"
                                            className="form-control"
                                            placeholder="Enter your password again"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn btn-primary w-100 py-2"
                                        disabled={loading}
                                    >
                                        {loading ? 'Creating account...' : 'Create account'}
                                    </button>

                                </form>

                                <div className="text-center mt-4">
                                    <span className="text-muted">
                                        Already have an account?
                                    </span>{' '}
                                    <Link to="/login" className="text-decoration-none fw-semibold">
                                        Sign in
                                    </Link>
                                </div>

                            </div>

                            <p className="text-center text-muted small mt-4">
                                By creating an account, you agree to our Terms of Service
                                and Privacy Policy.
                            </p>

                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default Register;
