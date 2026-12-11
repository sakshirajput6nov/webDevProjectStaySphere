import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const homeByRole = {
      admin: '/admin/dashboard',
      owner: '/owner/dashboard',
      vendor: '/vendor/dashboard',
      student: '/dashboard',
    };
    return <Navigate to={homeByRole[role] || '/'} replace />;
  }

  return children;
}
