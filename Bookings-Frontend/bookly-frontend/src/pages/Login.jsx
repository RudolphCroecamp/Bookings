import Navbar from '../components/Navbar';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/authContext';


import api from '../api/axios';

function Login() {
    const navigate = useNavigate();

    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    }


    async function handleSubmit(e) {
        e.preventDefault();

        setError('');
        setLoading(true);

        try {
            const response = await api.post('/auth/login', {
                email: formData.email.trim(),
                password: formData.password
            });

            const { accessToken } = response.data;

            // Set the authentication token and retrieve the user's business.
            await login(accessToken);

            navigate('/dashboard', { replace: true });


        } catch (err) {
            if (err.response?.status === 401) {
                setError('Incorrect email address or password.');
            } else {
                setError(
                    err.response?.data?.message ||
                    'Something went wrong. Please try again.'
                );
            }
        } finally {
            setLoading(false);
        }
    }


    return (
        <>
            <Navbar />

            <div className="auth-page">
                <div className="container">
                    <div className="row min-vh-100 align-items-center justify-content-center">

                        {/* Branding */}
                        <div className="col-lg-5 d-none d-lg-block">
                            <div className="auth-branding">
                                <Link to="/home" className="auth-logo">
                                    <i className="bi bi-calendar-check me-2"></i>
                                    Bookly
                                </Link>

                                <h1 className="mt-5">
                                    Welcome back.
                                    <br />
                                    Let's get you <span>booked.</span>
                                </h1>

                                <p>
                                    Manage your appointments, keep track of
                                    your business and make booking effortless.
                                </p>

                                <div className="auth-benefit">
                                    <i className="bi bi-check-circle-fill"></i>
                                    Manage your appointments
                                </div>

                                <div className="auth-benefit">
                                    <i className="bi bi-check-circle-fill"></i>
                                    Manage your business services
                                </div>

                                <div className="auth-benefit">
                                    <i className="bi bi-check-circle-fill"></i>
                                    Receive bookings through WhatsApp
                                </div>
                            </div>
                        </div>

                        {/* Login form */}
                        <div className="col-lg-5 col-md-8">

                            <div className="auth-card">

                                <div className="d-lg-none text-center mb-4">
                                    <Link to="/" className="auth-logo">
                                        <i className="bi bi-calendar-check me-2"></i>
                                        Bookly
                                    </Link>
                                </div>

                                <div className="mb-4">
                                    <h2>Welcome back!</h2>
                                    <p className="text-secondary">
                                        Enter your details to access your account.
                                    </p>
                                </div>

                                {error && (
                                    <div className="alert alert-danger" role="alert">
                                        {error}
                                    </div>
                                )}

                                <form onSubmit={handleSubmit}>

                                    <div className="mb-3">
                                        <label className="form-label">
                                            Email address
                                        </label>

                                        <input
                                            type="email"
                                            name="email"
                                            className="form-control form-control-lg"
                                            placeholder="you@example.com"
                                            value={formData.email}
                                            onChange={handleChange}
                                            autoComplete="email"
                                            required
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <div className="d-flex justify-content-between">
                                            <label className="form-label">
                                                Password
                                            </label>

                                            <a href="#forgot-password" className="small">
                                                Forgot password?
                                            </a>
                                        </div>

                                        <div className="input-group">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                name="password"
                                                className="form-control form-control-lg"
                                                placeholder="Enter your password"
                                                value={formData.password}
                                                onChange={handleChange}
                                                autoComplete="current-password"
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

                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-lg w-100 mt-3"
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2"></span>
                                                Signing in...
                                            </>
                                        ) : (
                                            <>
                                                Sign in
                                                <i className="bi bi-arrow-right ms-2"></i>
                                            </>
                                        )}
                                    </button>

                                </form>

                                <div className="text-center mt-4">
                                    <span className="text-secondary">
                                        Don't have an account?
                                    </span>

                                    <Link to="/register" className="ms-1 fw-semibold">
                                        Create account
                                    </Link>
                                </div>

                            </div>

                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default Login;
