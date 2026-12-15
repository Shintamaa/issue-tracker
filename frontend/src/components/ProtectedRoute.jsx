import { Navigate, Outlet } from 'react-router-dom';
import { getToken } from '../api';

// Halaman di dalam route ini hanya bisa dibuka jika sudah login
export default function ProtectedRoute() {
  return getToken() ? <Outlet /> : <Navigate to="/login" replace />;
}
