import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import MoldManagement from './pages/MoldManagement';
import MaintenanceLog from './pages/MaintenanceLog';
import UserManagement from './pages/UserManagement';
import Reports from './pages/Reports';
import LocationManagement from './pages/LocationManagement';
import Scanner from './pages/Scanner';
import MoldDetail from './pages/MoldDetail';
import Inventory from './pages/Inventory';
import { apiRequest } from './utils/api';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [scannedMoldId, setScannedMoldId] = useState(null);

  // Validate session on load
  useEffect(() => {
    const checkSession = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        const res = await apiRequest('/auth/verify');
        if (res.error) {
          // Token is invalid/expired
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
          setToken(null);
        } else if (res.data && res.data.user) {
          setUser(res.data.user);
        }
      }
      setVerifying(false);
    };

    checkSession();
  }, [token]);

  // Listen to logout events triggered by apiRequest wrapper
  useEffect(() => {
    const handleAuthChange = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener('auth-change', handleAuthChange);
    return () => {
      window.removeEventListener('auth-change', handleAuthChange);
    };
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setToken(localStorage.getItem('token'));
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setToken(null);
  };

  if (verifying) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc', color: '#1e3a8a', fontSize: '18px', fontWeight: 'bold' }}>
        Verifying user credentials...
      </div>
    );
  }

  // If user is not authenticated, show Login screen
  if (!user) {
    if (isRegistering) {
      return <Register onSwitchToLogin={() => setIsRegistering(false)} />;
    }
    return <Login onLoginSuccess={handleLoginSuccess} onSwitchToRegister={() => setIsRegistering(true)} />;
  }

  // Page switcher mapper
  const renderActivePage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} setMobileOpen={setMobileOpen} user={user} />;
      case 'molds':
        return <MoldManagement user={user} />;
      case 'inventory':
        return <Inventory user={user} />;
      case 'maintenance':
        return <MaintenanceLog user={user} />;
      case 'reports':
        return <Reports />;
      case 'locations':
        return <LocationManagement userRole={user.role} />;
      case 'users':
        return <UserManagement currentUser={user} />;
      case 'scanner':
        return <Scanner setActiveTab={setActiveTab} setScannedMoldId={setScannedMoldId} />;
      case 'mold-detail':
        return <MoldDetail moldId={scannedMoldId} setActiveTab={setActiveTab} setMobileOpen={setMobileOpen} />;
      default:
        return <Dashboard setActiveTab={setActiveTab} setMobileOpen={setMobileOpen} user={user} />;
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userRole={user.role}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        handleLogout={handleLogout}
      />

      {/* Main page content area */}
      <div className="main-content">
        {activeTab !== 'dashboard' && (
          <Navbar 
            activeTab={activeTab} 
            user={user} 
            setMobileOpen={setMobileOpen} 
          />
        )}
        <div style={{ flexGrow: 1 }}>
          {renderActivePage()}
        </div>
      </div>
    </div>
  );
}

export default App;
