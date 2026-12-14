import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

import '../styles/DashboardLayout.css';
import '../styles/Sidebar.css';

function DashboardLayout() {
    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main">
                <div className="dashboard-content">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

export default DashboardLayout;