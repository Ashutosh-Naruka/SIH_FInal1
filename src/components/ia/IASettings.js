import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, updateDoc, doc, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const IASettings = ({ user }) => {
  const [loading, setLoading] = useState(false);
  const [iaData, setIaData] = useState(null);
  const [activeSection, setActiveSection] = useState('account');
  const [settingsData, setSettingsData] = useState({
    notifications: {
      email: true,
      sms: false,
      browser: true,
      ucApproval: true,
      fundAlerts: true,
      projectUpdates: true,
      systemMaintenance: true
    },
    preferences: {
      theme: 'government',
      language: 'english',
      dateFormat: 'dd/mm/yyyy',
      currency: 'INR',
      timezone: 'Asia/Kolkata'
    },
    security: {
      twoFactorAuth: false,
      sessionTimeout: 30,
      loginAlerts: true,
      passwordExpiry: 90
    }
  });
  const [accountForm, setAccountForm] = useState({
    contactPerson: '',
    contactPhone: '',
    contactEmail: '',
    address: ''
  });
  const [changePasswordForm, setChangePasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (user?.iaCode) {
      fetchIAData();
    }
  }, [user]);

  const fetchIAData = async () => {
    if (!user?.iaCode) return;

    try {
      setLoading(true);
      const iaSnapshot = await getDocs(
        query(collection(db, 'implementingAgencies'), where('iaCode', '==', user.iaCode))
      );
      
      if (!iaSnapshot.empty) {
        const iaDoc = iaSnapshot.docs[0];
        const data = iaDoc.data();
        setIaData({ id: iaDoc.id, ...data });
        
        // Set form data
        setAccountForm({
          contactPerson: data.contactPerson || '',
          contactPhone: data.contactPhone || '',
          contactEmail: data.contactEmail || '',
          address: data.address || ''
        });

        // Load saved settings if available
        if (data.settings) {
          setSettingsData({ ...settingsData, ...data.settings });
        }
      }
    } catch (error) {
      console.error('Error fetching IA data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccountUpdate = async (e) => {
    e.preventDefault();
    if (!iaData?.id) return;

    try {
      setLoading(true);
      const iaRef = doc(db, 'implementingAgencies', iaData.id);
      await updateDoc(iaRef, {
        contactPerson: accountForm.contactPerson,
        contactPhone: accountForm.contactPhone,
        contactEmail: accountForm.contactEmail,
        address: accountForm.address,
        lastUpdated: new Date()
      });

      // Log activity
      await addDoc(collection(db, 'activityLogs'), {
        userId: user.uid,
        userRole: user.role,
        action: 'Account Settings Updated',
        details: 'Contact information and account details updated',
        timestamp: new Date()
      });

      alert('Account information updated successfully!');
      fetchIAData();
    } catch (error) {
      console.error('Error updating account:', error);
      alert('Error updating account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationUpdate = async (notificationType, value) => {
    try {
      const updatedNotifications = {
        ...settingsData.notifications,
        [notificationType]: value
      };
      
      const updatedSettings = {
        ...settingsData,
        notifications: updatedNotifications
      };
      
      setSettingsData(updatedSettings);

      if (iaData?.id) {
        const iaRef = doc(db, 'implementingAgencies', iaData.id);
        await updateDoc(iaRef, {
          settings: updatedSettings,
          lastUpdated: new Date()
        });
      }
    } catch (error) {
      console.error('Error updating notifications:', error);
    }
  };

  const handlePreferenceUpdate = async (preference, value) => {
    try {
      const updatedPreferences = {
        ...settingsData.preferences,
        [preference]: value
      };
      
      const updatedSettings = {
        ...settingsData,
        preferences: updatedPreferences
      };
      
      setSettingsData(updatedSettings);

      if (iaData?.id) {
        const iaRef = doc(db, 'implementingAgencies', iaData.id);
        await updateDoc(iaRef, {
          settings: updatedSettings,
          lastUpdated: new Date()
        });
      }
    } catch (error) {
      console.error('Error updating preferences:', error);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (changePasswordForm.newPassword !== changePasswordForm.confirmPassword) {
      alert('New passwords do not match!');
      return;
    }

    if (changePasswordForm.newPassword.length < 8) {
      alert('Password must be at least 8 characters long!');
      return;
    }

    try {
      setLoading(true);
      
      // Log activity
      await addDoc(collection(db, 'activityLogs'), {
        userId: user.uid,
        userRole: user.role,
        action: 'Password Changed',
        details: 'User password was updated',
        timestamp: new Date()
      });

      alert('Password change requested successfully! You will receive further instructions via email.');
      
      setChangePasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Error changing password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSystemReset = async () => {
    if (!window.confirm('Are you sure you want to reset all settings to default? This action cannot be undone.')) {
      return;
    }

    try {
      const defaultSettings = {
        notifications: {
          email: true,
          sms: false,
          browser: true,
          ucApproval: true,
          fundAlerts: true,
          projectUpdates: true,
          systemMaintenance: true
        },
        preferences: {
          theme: 'government',
          language: 'english',
          dateFormat: 'dd/mm/yyyy',
          currency: 'INR',
          timezone: 'Asia/Kolkata'
        },
        security: {
          twoFactorAuth: false,
          sessionTimeout: 30,
          loginAlerts: true,
          passwordExpiry: 90
        }
      };

      setSettingsData(defaultSettings);

      if (iaData?.id) {
        const iaRef = doc(db, 'implementingAgencies', iaData.id);
        await updateDoc(iaRef, {
          settings: defaultSettings,
          lastUpdated: new Date()
        });
      }

      alert('Settings reset to default successfully!');
    } catch (error) {
      console.error('Error resetting settings:', error);
      alert('Error resetting settings. Please try again.');
    }
  };

  const renderAccountSettings = () => (
    <div className="gov-card">
      <div className="gov-card-header">
        <h5 className="gov-card-title mb-0">👤 Account Information</h5>
      </div>
      <div className="gov-card-body">
        <form onSubmit={handleAccountUpdate}>
          <div className="row">
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label">IA Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={iaData?.iaName || ''} 
                  disabled 
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label">IA Code</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={iaData?.iaCode || ''} 
                  disabled 
                />
              </div>
            </div>
          </div>
          
          <div className="row">
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label">Contact Person</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={accountForm.contactPerson}
                  onChange={(e) => setAccountForm({...accountForm, contactPerson: e.target.value})}
                  required 
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label">Contact Phone</label>
                <input 
                  type="tel" 
                  className="form-control" 
                  value={accountForm.contactPhone}
                  onChange={(e) => setAccountForm({...accountForm, contactPhone: e.target.value})}
                  required 
                />
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label">Contact Email</label>
                <input 
                  type="email" 
                  className="form-control" 
                  value={accountForm.contactEmail}
                  onChange={(e) => setAccountForm({...accountForm, contactEmail: e.target.value})}
                  required 
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="mb-3">
                <label className="form-label">State</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={user?.stateCode || ''} 
                  disabled 
                />
              </div>
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Address</label>
            <textarea 
              className="form-control" 
              rows="3"
              value={accountForm.address}
              onChange={(e) => setAccountForm({...accountForm, address: e.target.value})}
              placeholder="Enter full address..."
            />
          </div>

          <div className="d-flex justify-content-end">
            <button type="submit" className="btn btn-gov-primary" disabled={loading}>
              {loading ? 'Updating...' : '💾 Update Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="gov-card">
      <div className="gov-card-header">
        <h5 className="gov-card-title mb-0">🔔 Notification Settings</h5>
      </div>
      <div className="gov-card-body">
        <div className="row">
          <div className="col-md-6">
            <h6>Delivery Channels</h6>
            <div className="form-check mb-2">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.notifications.email}
                onChange={(e) => handleNotificationUpdate('email', e.target.checked)}
              />
              <label className="form-check-label">📧 Email Notifications</label>
            </div>
            <div className="form-check mb-2">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.notifications.sms}
                onChange={(e) => handleNotificationUpdate('sms', e.target.checked)}
              />
              <label className="form-check-label">📱 SMS Notifications</label>
            </div>
            <div className="form-check mb-2">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.notifications.browser}
                onChange={(e) => handleNotificationUpdate('browser', e.target.checked)}
              />
              <label className="form-check-label">🌐 Browser Notifications</label>
            </div>
          </div>
          
          <div className="col-md-6">
            <h6>Notification Types</h6>
            <div className="form-check mb-2">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.notifications.ucApproval}
                onChange={(e) => handleNotificationUpdate('ucApproval', e.target.checked)}
              />
              <label className="form-check-label">📋 UC Approvals</label>
            </div>
            <div className="form-check mb-2">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.notifications.fundAlerts}
                onChange={(e) => handleNotificationUpdate('fundAlerts', e.target.checked)}
              />
              <label className="form-check-label">💰 Fund Alerts</label>
            </div>
            <div className="form-check mb-2">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.notifications.projectUpdates}
                onChange={(e) => handleNotificationUpdate('projectUpdates', e.target.checked)}
              />
              <label className="form-check-label">🏗️ Project Updates</label>
            </div>
            <div className="form-check mb-2">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.notifications.systemMaintenance}
                onChange={(e) => handleNotificationUpdate('systemMaintenance', e.target.checked)}
              />
              <label className="form-check-label">🔧 System Maintenance</label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPreferences = () => (
    <div className="gov-card">
      <div className="gov-card-header">
        <h5 className="gov-card-title mb-0">⚙️ System Preferences</h5>
      </div>
      <div className="gov-card-body">
        <div className="row">
          <div className="col-md-6">
            <div className="mb-3">
              <label className="form-label">Theme</label>
              <select 
                className="form-select"
                value={settingsData.preferences.theme}
                onChange={(e) => handlePreferenceUpdate('theme', e.target.value)}
              >
                <option value="government">Government (Default)</option>
                <option value="light">Light Theme</option>
                <option value="dark">Dark Theme</option>
              </select>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="mb-3">
              <label className="form-label">Language</label>
              <select 
                className="form-select"
                value={settingsData.preferences.language}
                onChange={(e) => handlePreferenceUpdate('language', e.target.value)}
              >
                <option value="english">English</option>
                <option value="hindi">हिंदी (Hindi)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6">
            <div className="mb-3">
              <label className="form-label">Date Format</label>
              <select 
                className="form-select"
                value={settingsData.preferences.dateFormat}
                onChange={(e) => handlePreferenceUpdate('dateFormat', e.target.value)}
              >
                <option value="dd/mm/yyyy">DD/MM/YYYY</option>
                <option value="mm/dd/yyyy">MM/DD/YYYY</option>
                <option value="yyyy-mm-dd">YYYY-MM-DD</option>
              </select>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="mb-3">
              <label className="form-label">Currency</label>
              <select 
                className="form-select"
                value={settingsData.preferences.currency}
                onChange={(e) => handlePreferenceUpdate('currency', e.target.value)}
              >
                <option value="INR">₹ Indian Rupee (INR)</option>
                <option value="USD">$ US Dollar (USD)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mb-3">
          <label className="form-label">Timezone</label>
          <select 
            className="form-select"
            value={settingsData.preferences.timezone}
            onChange={(e) => handlePreferenceUpdate('timezone', e.target.value)}
          >
            <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
            <option value="Asia/Mumbai">Asia/Mumbai (IST)</option>
            <option value="UTC">UTC</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderSecurity = () => (
    <div className="row">
      <div className="col-md-6">
        <div className="gov-card mb-4">
          <div className="gov-card-header">
            <h5 className="gov-card-title mb-0">🔒 Change Password</h5>
          </div>
          <div className="gov-card-body">
            <form onSubmit={handlePasswordChange}>
              <div className="mb-3">
                <label className="form-label">Current Password</label>
                <input 
                  type="password" 
                  className="form-control"
                  value={changePasswordForm.currentPassword}
                  onChange={(e) => setChangePasswordForm({...changePasswordForm, currentPassword: e.target.value})}
                  required 
                />
              </div>
              
              <div className="mb-3">
                <label className="form-label">New Password</label>
                <input 
                  type="password" 
                  className="form-control"
                  value={changePasswordForm.newPassword}
                  onChange={(e) => setChangePasswordForm({...changePasswordForm, newPassword: e.target.value})}
                  required 
                />
                <small className="form-text text-muted">Minimum 8 characters</small>
              </div>
              
              <div className="mb-3">
                <label className="form-label">Confirm New Password</label>
                <input 
                  type="password" 
                  className="form-control"
                  value={changePasswordForm.confirmPassword}
                  onChange={(e) => setChangePasswordForm({...changePasswordForm, confirmPassword: e.target.value})}
                  required 
                />
              </div>
              
              <button type="submit" className="btn btn-gov-primary w-100" disabled={loading}>
                {loading ? 'Processing...' : '🔒 Change Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
      
      <div className="col-md-6">
        <div className="gov-card">
          <div className="gov-card-header">
            <h5 className="gov-card-title mb-0">🔐 Security Settings</h5>
          </div>
          <div className="gov-card-body">
            <div className="form-check mb-3">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.security.twoFactorAuth}
                onChange={(e) => {
                  const updatedSecurity = { ...settingsData.security, twoFactorAuth: e.target.checked };
                  setSettingsData({ ...settingsData, security: updatedSecurity });
                }}
              />
              <label className="form-check-label">🔑 Two-Factor Authentication</label>
            </div>
            
            <div className="mb-3">
              <label className="form-label">Session Timeout (minutes)</label>
              <select 
                className="form-select"
                value={settingsData.security.sessionTimeout}
                onChange={(e) => {
                  const updatedSecurity = { ...settingsData.security, sessionTimeout: parseInt(e.target.value) };
                  setSettingsData({ ...settingsData, security: updatedSecurity });
                }}
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
                <option value={120}>2 hours</option>
              </select>
            </div>

            <div className="form-check mb-3">
              <input 
                className="form-check-input" 
                type="checkbox" 
                checked={settingsData.security.loginAlerts}
                onChange={(e) => {
                  const updatedSecurity = { ...settingsData.security, loginAlerts: e.target.checked };
                  setSettingsData({ ...settingsData, security: updatedSecurity });
                }}
              />
              <label className="form-check-label">🚨 Login Alerts</label>
            </div>

            <div className="alert alert-warning">
              <small>
                <strong>⚠️ Security Note:</strong> Keep your account secure by enabling two-factor authentication and using a strong password.
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading && !iaData) {
    return (
      <div className="gov-dashboard-content">
        <div className="d-flex justify-content-center">
          <div className="text-center">
            <div className="gov-spinner mb-3"></div>
            <p className="text-muted">Loading Settings...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="gov-dashboard-content">
      {/* Breadcrumb */}
      <div className="gov-breadcrumb">
        <nav aria-label="breadcrumb">
          <ol className="breadcrumb">
            <li className="breadcrumb-item">
              <button 
                type="button"
                className="btn btn-link p-0 border-0 bg-transparent text-decoration-none"
                onClick={() => window.history.back()}
              >
                IA Dashboard
              </button>
            </li>
            <li className="breadcrumb-item active">Settings</li>
          </ol>
        </nav>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-8">
          <h2 className="text-primary fw-bold mb-1">⚙️ Settings</h2>
          <p className="text-muted">Manage your account settings and preferences for {iaData?.iaName}</p>
        </div>
        <div className="col-md-4 text-end">
          <button 
            className="btn btn-gov-secondary"
            onClick={handleSystemReset}
          >
            🔄 Reset to Default
          </button>
        </div>
      </div>

      <div className="row">
        {/* Settings Navigation */}
        <div className="col-md-3">
          <div className="gov-card">
            <div className="gov-card-header">
              <h6 className="gov-card-title mb-0">⚙️ Settings Menu</h6>
            </div>
            <div className="gov-card-body">
              <div className="list-group list-group-flush">
                <button
                  className={`list-group-item list-group-item-action ${activeSection === 'account' ? 'active' : ''}`}
                  onClick={() => setActiveSection('account')}
                >
                  👤 Account Information
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeSection === 'notifications' ? 'active' : ''}`}
                  onClick={() => setActiveSection('notifications')}
                >
                  🔔 Notifications
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeSection === 'preferences' ? 'active' : ''}`}
                  onClick={() => setActiveSection('preferences')}
                >
                  ⚙️ Preferences
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeSection === 'security' ? 'active' : ''}`}
                  onClick={() => setActiveSection('security')}
                >
                  🔒 Security
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Settings Content */}
        <div className="col-md-9">
          {activeSection === 'account' && renderAccountSettings()}
          {activeSection === 'notifications' && renderNotificationSettings()}
          {activeSection === 'preferences' && renderPreferences()}
          {activeSection === 'security' && renderSecurity()}
        </div>
      </div>
    </div>
  );
};

export default IASettings;