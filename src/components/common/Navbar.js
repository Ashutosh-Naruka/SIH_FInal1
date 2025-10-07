import React from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../../config/firebase';
import '../../styles/government.css';

const Navbar = ({ user, setUser }) => {

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
      alert('Error logging out. Please try again.');
    }
  };





  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'CENTRAL': return 'Central Government';
      case 'STATE': return 'State Government';
      case 'IA': return 'Implementing Agency';
      case 'EA': return 'Executing Agency';
      default: return role;
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'CENTRAL': return '🏛️';
      case 'STATE': return '🏢';
      case 'IA': return '🔧';
      case 'EA': return '⚡';
      default: return '👤';
    }
  };

  const navigate = useNavigate();

  const getDashboardRoute = (role) => {
    switch (role) {
      case 'CENTRAL': return '/central';
      case 'STATE': return '/state';
      case 'IA': return '/ia';
      case 'EA': return '/ea';
      default: return '/';
    }
  };

  const goToDashboard = () => {
    navigate(getDashboardRoute(user?.role));
  };

  const goToCentralFundAllocation = () => navigate('/central?view=fund-allocation');
  const goToCentralReports = () => navigate('/central?view=reports');

  const goToIASubmitUC = () => navigate('/ia?view=uc-submission');
  const goToIAFundAllocation = () => navigate('/ia?view=fund-allocation');
  const goToIAReports = () => navigate('/ia?view=reports');
  const goToIASettings = () => navigate('/ia?view=settings');

  const handleReportsClick = () => {
    if (user?.role === 'CENTRAL') return goToCentralReports();
    if (user?.role === 'IA') return goToIAReports();
    alert('Reports will be available soon for your role.');
  };

  const handleSettingsClickTop = () => {
    if (user?.role === 'IA') return goToIASettings();
    alert('Settings will be available soon for your role.');
  };

  const handleNotificationsClick = () => {
    alert('Notifications center will be available soon.');
  };

  return (
    <div className="gov-header">
      {/* Top Bar */}
      <div className="gov-top-bar">
        <div className="container-fluid">
          <div className="row">
            <div className="col text-end">
              <span className="me-3">📧 support@pmajay.gov.in</span>
              <span className="me-3">📞 1800-XXX-XXXX</span>
              <span>🕐 {new Date().toLocaleString('en-IN', { 
                timeZone: 'Asia/Kolkata',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="gov-main-header">
        <div className="container-fluid">
          <div className="row align-items-center">
            <div className="col-md-6">
              <div className="gov-logo">
                <div className="gov-emblem">
                  🏥
                </div>
                <div className="gov-title">
                  <h1>PM-AJAY Dashboard</h1>
                  <p className="gov-subtitle">Pradhan Mantri - Arogya Jyoti Yojana</p>
                </div>
              </div>
            </div>
            <div className="col-md-6 text-end">
              <div className="d-flex align-items-center justify-content-end gap-3">
                <div className="text-end">
                  <div className="fw-bold">{user?.displayName}</div>
                  <small className="text-light">
                    {getRoleIcon(user?.role)} {getRoleDisplayName(user?.role)}
                    {user?.stateCode && ` - ${user.stateCode}`}
                  </small>
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  type="button"
                  onClick={() => {
                    if (window.confirm('Are you sure you want to logout?\\n\\nYou will be redirected to the login page.')) {
                      handleLogout();
                    }
                  }}
                >
                  🚪 Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="gov-navbar">
        <div className="container-fluid">
          <nav className="navbar navbar-expand-lg p-0">
            <div className="navbar-nav flex-row">
              <button type="button" onClick={goToDashboard} className="nav-link gov-nav-link active btn btn-link border-0 bg-transparent" style={{ textDecoration: 'none' }}>
                📊 Dashboard
              </button>
              {user?.role === 'CENTRAL' && (
                <button type="button" onClick={goToCentralFundAllocation} className="nav-link gov-nav-link btn btn-link border-0 bg-transparent" style={{ textDecoration: 'none' }}>
                  💰 Fund Allocation
                </button>
              )}
              {user?.role === 'IA' && (
                <>
                  <button type="button" onClick={goToIASubmitUC} className="nav-link gov-nav-link btn btn-link border-0 bg-transparent" style={{ textDecoration: 'none' }}>
                    📋 Submit UC
                  </button>
                  <button type="button" onClick={goToIAFundAllocation} className="nav-link gov-nav-link btn btn-link border-0 bg-transparent" style={{ textDecoration: 'none' }}>
                    💰 Allocate Funds
                  </button>
                </>
              )}
              <button type="button" onClick={handleReportsClick} className="nav-link gov-nav-link btn btn-link border-0 bg-transparent" style={{ textDecoration: 'none' }}>
                📈 Reports
              </button>
              <button type="button" onClick={handleNotificationsClick} className="nav-link gov-nav-link btn btn-link border-0 bg-transparent" style={{ textDecoration: 'none' }}>
                🔔 Notifications
              </button>
              <button type="button" onClick={handleSettingsClickTop} className="nav-link gov-nav-link btn btn-link border-0 bg-transparent" style={{ textDecoration: 'none' }}>
                ⚙️ Settings
              </button>
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
