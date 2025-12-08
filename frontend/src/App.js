// src/App.jsx
import React, { useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import twemoji from 'twemoji'; // ✅ Import Twemoji

// --- IMPORT ALL YOUR PAGE COMPONENTS ---
import Home from './Home';
import Login from './Login';
import Clients from './Clients.jsx';
import Architects from './Architects';
import Projects from './Projects';
import PaymentsPage from './PaymentsPage';
import DirectorDashboard from './DirectorDashboard';
import ArchitectDashboard from './ArchitectDashboard';
import ArchitectDetail from './ArchitectDetail'; // ✅ New import
import Codification from './Codification'; // ✅ New codification system
import SuivisChantier from './SuivisChantier'; // ✅ Cashflow tracking
import SuivisChantierDetail from './SuivisChantierDetail'; // ✅ Cashflow detail
import LicenseGate from './components/LicenseGate'; // ✅ License check
import LicensePage from './LicensePage'; // ✅ License management page
// --- END OF COMPONENT IMPORTS ---

/**
 * Protected Route Component with Role-Based Access Control
 */
const ProtectedRoute = ({ element: Component, allowedRoles }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const hasHandledAuth = useRef(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (hasHandledAuth.current) return;

    const checkAuth = () => {
      const token = localStorage.getItem('authToken');
      const tokenTime = localStorage.getItem('authTokenTime');

      // Check if token is older than 24 hours
      if (tokenTime) {
        const tokenAge = Date.now() - parseInt(tokenTime);
        const twentyFourHours = 24 * 60 * 60 * 1000;

        if (tokenAge > twentyFourHours) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('authTokenTime');
          hasHandledAuth.current = true;
          setTimeout(() => {
            setIsChecking(false);
            navigate('/login', { replace: true });
          }, 0);
          return;
        }
      }

      if (!token) {
        hasHandledAuth.current = true;
        setTimeout(() => {
          setIsChecking(false);
          navigate('/login', { replace: true });
        }, 0);
        return;
      }

      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const isExpired = payload.exp * 1000 <= Date.now();

        if (isExpired) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('authTokenTime');
          hasHandledAuth.current = true;
          setTimeout(() => {
            setIsChecking(false);
            navigate('/login', { replace: true });
          }, 0);
          return;
        }

        if (allowedRoles && !allowedRoles.includes(payload.role)) {
          toast.error('Access denied');
          hasHandledAuth.current = true;
          setTimeout(() => {
            setIsChecking(false);
            navigate('/', { replace: true });
          }, 0);
          return;
        }

        // All good — render component
        hasHandledAuth.current = true;
        setIsAuthenticated(true);
        setIsChecking(false);
      } catch (e) {
        console.error('Invalid token', e);
        localStorage.removeItem('authToken');
        localStorage.removeItem('authTokenTime');
        hasHandledAuth.current = true;
        setTimeout(() => {
          setIsChecking(false);
          navigate('/login', { replace: true });
        }, 0);
      }
    };

    checkAuth();
  }, [navigate, location.pathname, allowedRoles]);

  // While checking auth, show nothing (prevents flash)
  if (isChecking || !isAuthenticated) return null;

  return <Component />;
};

export default function App() {
  // ✅ Parse emojis on render
  useEffect(() => {
    twemoji.parse(document.body, {
      folder: 'svg',
      ext: '.svg'
    });
  });

  return (
    <>
      <ToastContainer position="top-right" autoClose={5000} />
      <LicenseGate>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />

          {/* Home is PUBLIC but shows login if not authenticated */}
          <Route path="/" element={<Home />} />

          {/* Protected Routes */}
          <Route
            path="/clients"
            element={<ProtectedRoute element={Clients} allowedRoles={['admin', 'architect']} />}
          />
          <Route
            path="/projects"
            element={<ProtectedRoute element={Projects} allowedRoles={['admin', 'architect']} />}
          />
          <Route
            path="/projects/:id/payments"
            element={<ProtectedRoute element={PaymentsPage} allowedRoles={['admin', 'architect']} />}
          />
          <Route
            path="/architects"
            element={<ProtectedRoute element={Architects} allowedRoles={['admin']} />}
          />
          {/* ✅ NEW: Architect Detail Route */}
          <Route
            path="/architects/:id"
            element={<ProtectedRoute element={ArchitectDetail} allowedRoles={['admin']} />}
          />
          <Route
            path="/director-dashboard"
            element={<ProtectedRoute element={DirectorDashboard} allowedRoles={['admin']} />}
          />
          <Route
            path="/architect-dashboard"
            element={<ProtectedRoute element={ArchitectDashboard} allowedRoles={['architect']} />}
          />
          <Route
            path="/codification"
            element={<ProtectedRoute element={Codification} allowedRoles={['admin', 'architect']} />}
          />
          {/* ✅ NEW: Suivis Chantier Routes */}
          <Route
            path="/suivis-chantier"
            element={
              <ProtectedRoute element={SuivisChantier} allowedRoles={['admin', 'architect']} />
            }
          />
          <Route
            path="/suivis-chantier/:id"
            element={
              <ProtectedRoute element={SuivisChantierDetail} allowedRoles={['admin', 'architect']} />
            }
          />

          {/* License Page */}
          <Route path="/license" element={<LicensePage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </LicenseGate>
    </>
  );
}
