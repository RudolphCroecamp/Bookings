
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authContext';

function ProtectedRoute({ requireBusiness = false }) {
    const { isAuthenticated, business, loading } = useAuth();

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center min-vh-100">
                <div className="spinner-border text-primary"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Only business-specific pages require a registered business.
    if (requireBusiness && !business) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
