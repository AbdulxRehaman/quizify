import React from 'react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import StudentDashboard from './student/StudentDashboard';
import HostDashboard from './host/HostDashboard';
import AdminDashboard from './admin/AdminDashboard';

const Dashboard = () => {
  const { user } = useAuth();

  const renderRoleDashboard = () => {
    if (user?.role === 'admin') return <AdminDashboard />;
    if (user?.role === 'host') return <HostDashboard />;
    return <StudentDashboard />;
  };

  return <DashboardLayout>{renderRoleDashboard()}</DashboardLayout>;
};

export default Dashboard;
