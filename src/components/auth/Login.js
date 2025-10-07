import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../config/firebase';
import { useNavigate } from 'react-router-dom';
import '../../styles/government.css';

const Login = ({ setUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Get user data from Firestore
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const userData = { uid: user.uid, ...userDoc.data() };
        setUser(userData);
        
        // Redirect based on role
        switch (userData.role) {
          case 'CENTRAL':
            navigate('/central');
            break;
          case 'STATE':
            navigate('/state');
            break;
          case 'IA':
            navigate('/ia');
            break;
          case 'EA':
            navigate('/ea');
            break;
          default:
            navigate('/');
        }
      } else {
        setError('User data not found. Please contact administrator.');
      }
    } catch (error) {
      console.error('Login error:', error);
      // Provide user-friendly error messages
      switch (error.code) {
        case 'auth/user-not-found':
          setError('No account found with this email address.');
          break;
        case 'auth/wrong-password':
          setError('Incorrect password. Please try again.');
          break;
        case 'auth/invalid-email':
          setError('Please enter a valid email address.');
          break;
        case 'auth/user-disabled':
          setError('This account has been disabled. Please contact support.');
          break;
        case 'auth/too-many-requests':
          setError('Too many failed attempts. Please try again later.');
          break;
        default:
          setError('Login failed. Please check your credentials and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const demoCredentials = [
    { email: 'central@pmajay.gov.in', role: 'Central Admin' },
    { email: 'state.mh@govt.in', role: 'State MH' },
    { email: 'state.up@govt.in', role: 'State UP' },
    { email: 'ia.mh.mumbai@agency.com', role: 'IA Mumbai' },
    { email: 'ia.mh.pune@agency.com', role: 'IA Pune' },
    { email: 'ia.up.lucknow@agency.com', role: 'IA Lucknow' },
    { email: 'ia.up.kanpur@agency.com', role: 'IA Kanpur' },
    { email: 'ea.mh.mumbai.001@field.com', role: 'EA Mumbai 001' },
  ];

  const handleDemoLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123'); // All demo accounts use this password
  };

  return (
    <div className="gov-dashboard min-vh-100 d-flex align-items-center justify-content-center">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="gov-card gov-card-animate">
              <div className="gov-card-body p-5">
                <div className="text-center mb-4">
                  <div className="gov-emblem mx-auto mb-3" style={{ width: '80px', height: '80px', fontSize: '32px' }}>
                    🏥
                  </div>
                  <h2 className="text-primary fw-bold mb-2">PM-AJAY Dashboard</h2>
                  <p className="text-muted">Pradhan Mantri - Arogya Jyoti Yojana</p>
                  <small className="text-info">Central – State – IA – EA Management System</small>
                </div>

              {error && (
                <div className="gov-alert gov-alert-danger mb-3" role="alert">
                  <strong>⚠️ Error:</strong> {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="email" className="gov-form-label">
                    📧 Email Address
                  </label>
                  <input
                    type="email"
                    className="form-control gov-form-control"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your official email address"
                    required
                    autoComplete="email"
                  />
                </div>

                <div className="mb-3">
                  <label htmlFor="password" className="gov-form-label">
                    🔒 Password
                  </label>
                  <input
                    type="password"
                    className="form-control gov-form-control"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-gov-primary w-100 mb-3"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="gov-spinner d-inline-block me-2" style={{ width: '20px', height: '20px' }}></div>
                      Signing in...
                    </>
                  ) : (
                    '✓ Sign In to Dashboard'
                  )}
                </button>
              </form>

              <hr className="my-4" />
              
              <div className="mt-3">
                <div className="gov-alert gov-alert-success mb-3">
                  <h6 className="mb-2">🎯 Demo Accounts Available</h6>
                  <small>Use these credentials to test different user roles</small>
                  <br />
                  <small><strong>Password for all accounts:</strong> password123</small>
                </div>
                <div className="d-grid gap-2">
                  {demoCredentials.map((cred, index) => (
                    <button
                      key={index}
                      type="button"
                      className="btn btn-outline-secondary btn-sm text-start d-flex justify-content-between align-items-center"
                      onClick={() => handleDemoLogin(cred.email)}
                    >
                      <div>
                        <strong>{cred.role}</strong>
                        <br />
                        <small className="text-muted">{cred.email}</small>
                      </div>
                      <span className="badge badge-gov-secondary">Login</span>
                    </button>
                  ))}
                </div>
                <div className="text-center mt-3">
                  <small className="text-muted">
                    📞 For support: support@pmajay.gov.in | 1800-XXX-XXXX
                  </small>
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
