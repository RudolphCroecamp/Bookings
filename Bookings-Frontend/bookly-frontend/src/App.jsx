
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider } from './context/authContext';
import ProtectedRoute from './components/ProtectedRoute';

import Home from "./pages/Home"

import Login from './pages/Login';
import Register from './pages/Register';
import RegisterBusiness from './pages/RegisterBusiness';

import Dashboard from './pages/dashboard/Dashboard';
import Appointments from './pages/dashboard/Appointments';
import BusinessProfile from './pages/dashboard/BusinessProfile';
import OperatingHours from './pages/dashboard/OperatingHours';
import Services from './pages/dashboard/Services';
import Businesses from './pages/dashboard/Businesses';
import LoyaltyProgram from "./pages/dashboard/LoyaltyProgram"

import Reports from "./pages/dashboard/reports";

import DashboardLayout from './layouts/DashboardLayout';

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    {/* Public pages */}
                    <Route path="/home" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* All authenticated users */}
                    <Route element={<ProtectedRoute />}>
                        <Route element={<DashboardLayout />}>
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/businesses" element={<Businesses />} />
                        </Route>

                        {/* Register business */}
                        <Route
                            path="/register_business"
                            element={<RegisterBusiness />}
                        />

                        {/* Pages requiring a business */}
                        <Route element={<ProtectedRoute requireBusiness />}>
                            <Route element={<DashboardLayout />}>
                                <Route path="/appointments" element={<Appointments />} />
                                <Route path="/business" element={<BusinessProfile />} />
                                <Route path="/operating-hours" element={<OperatingHours />} />
                                <Route path="/services" element={<Services />} />
                                <Route path="/loyalty-program" element={<LoyaltyProgram />} />
                                <Route path="/reports" element={<Reports />} />
                            </Route>
                        </Route>
                    </Route>

                    <Route path="/" element={<Navigate to="/home" replace />} />
                    <Route path="*" element={<Navigate to="/home" replace />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
