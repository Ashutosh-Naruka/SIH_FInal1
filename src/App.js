import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './config/firebase';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/government.css';

// Components
import Login from './components/auth/Login';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Navbar from './components/common/Navbar';
import CentralDashboard from './components/dashboards/CentralDashboard';
import StateDashboard from './components/dashboards/StateDashboard';
import IADashboard from './components/dashboards/IADashboard';
import EADashboard from './components/dashboards/EADashboard';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setUser({ uid: firebaseUser.uid, ...userDoc.data() });
          } else {
            console.error('User document not found');
            setUser(null);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100 gov-dashboard">
        <div className="text-center">
          <div className="gov-spinner mb-3"></div>
          <p className="text-muted">Loading PM-AJAY Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="App gov-dashboard">
        {user && <Navbar user={user} setUser={setUser} />}
        
        <Routes>
          {/* Login Route */}
          <Route 
            path="/login" 
            element={user ? <Navigate to={getDashboardRoute(user.role)} replace /> : <Login setUser={setUser} />} 
          />
          
          {/* Default Route */}
          <Route 
            path="/" 
            element={user ? <Navigate to={getDashboardRoute(user.role)} replace /> : <Navigate to="/login" replace />} 
          />
          
          {/* Central Dashboard */}
          <Route 
            path="/central" 
            element={
              <ProtectedRoute user={user} allowedRoles={['CENTRAL']}>
                <CentralDashboard user={user} />
              </ProtectedRoute>
            } 
          />
          
          {/* State Dashboard */}
          <Route 
            path="/state" 
            element={
              <ProtectedRoute user={user} allowedRoles={['STATE']}>
                <StateDashboard user={user} />
              </ProtectedRoute>
            } 
          />
          
          {/* IA Dashboard */}
          <Route 
            path="/ia" 
            element={
              <ProtectedRoute user={user} allowedRoles={['IA']}>
                <IADashboard user={user} />
              </ProtectedRoute>
            } 
          />
          
          {/* EA Dashboard */}
          <Route 
            path="/ea" 
            element={
              <ProtectedRoute user={user} allowedRoles={['EA']}>
                <EADashboard user={user} />
              </ProtectedRoute>
            } 
          />
          
          {/* Fallback Route */}
          <Route 
            path="*" 
            element={<Navigate to={user ? getDashboardRoute(user.role) : "/login"} replace />} 
          />
        </Routes>
      </div>
    </Router>
  );
}

// Helper function to get dashboard route based on role
function getDashboardRoute(role) {
  switch (role) {
    case 'CENTRAL': return '/central';
    case 'STATE': return '/state';
    case 'IA': return '/ia';
    case 'EA': return '/ea';
    default: return '/login';
  }
}

export default App;
