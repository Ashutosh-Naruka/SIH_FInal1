import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const StateDashboard = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [stateData, setStateData] = useState(null);
  const [pendingUCs, setPendingUCs] = useState([]);
  const [agencies, setAgencies] = useState([]);
  const [executingAgencies, setExecutingAgencies] = useState([]);
  const [activeView, setActiveView] = useState('dashboard');
  const [showAddIAModal, setShowAddIAModal] = useState(false);
  const [newIA, setNewIA] = useState({
    iaName: '',
    district: '',
    contactPerson: '',
    contactPhone: '',
    contactEmail: ''
  });

  useEffect(() => {
    if (user?.stateCode) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user?.stateCode) return;

    try {
      setLoading(true);

      // Fetch state data
      const statesSnapshot = await getDocs(
        query(collection(db, 'states'), where('stateCode', '==', user.stateCode))
      );
      if (!statesSnapshot.empty) {
        const stateDoc = statesSnapshot.docs[0];
        setStateData({ id: stateDoc.id, ...stateDoc.data() });
      }

      // Fetch pending UCs for this state
      const ucsSnapshot = await getDocs(
        query(
          collection(db, 'utilizationCertificates'),
          where('stateCode', '==', user.stateCode),
          where('status', '==', 'Pending Approval')
        )
      );
      const ucsData = ucsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPendingUCs(ucsData);

      // Fetch implementing agencies for this state
      const iaSnapshot = await getDocs(
        query(collection(db, 'implementingAgencies'), where('stateCode', '==', user.stateCode))
      );
      const iaData = iaSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAgencies(iaData);

      // Fetch executing agencies for this state
      const eaSnapshot = await getDocs(
        query(collection(db, 'executingAgencies'), where('stateCode', '==', user.stateCode))
      );
      const eaData = eaSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setExecutingAgencies(eaData);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUCApproval = async (ucId, action) => {
    try {
      const ucRef = doc(db, 'utilizationCertificates', ucId);
      await updateDoc(ucRef, {
        status: action === 'approve' ? 'Approved' : 'Rejected',
        approvalDate: action === 'approve' ? new Date() : null,
        daysPending: 0,
        lastUpdated: new Date()
      });

      // Create alert for IA
      const uc = pendingUCs.find(u => u.id === ucId);
      if (uc) {
        await addDoc(collection(db, 'alerts'), {
          fromRole: 'STATE',
          toRole: 'IA',
          recipientId: uc.iaCode,
          message: `Utilization Certificate ${ucId} has been ${action === 'approve' ? 'approved' : 'rejected'}`,
          timestamp: new Date(),
          priority: 'High',
          status: 'Unread',
          relatedProjectId: null,
          createdAt: new Date()
        });
      }

      fetchDashboardData();
      alert(`UC ${action === 'approve' ? 'approved' : 'rejected'} successfully!`);
    } catch (error) {
      console.error('Error updating UC:', error);
      alert('Error updating UC. Please try again.');
    }
  };

  const handleAddIA = async (e) => {
    e.preventDefault();
    
    try {
      const iaCode = `IA-${user.stateCode}-${String(agencies.length + 1).padStart(3, '0')}`;
      
      await addDoc(collection(db, 'implementingAgencies'), {
        ...newIA,
        iaCode,
        stateCode: user.stateCode,
        totalFunds: 0,
        fundsDistributed: 0,
        projectCompletion: 0,
        totalEAs: 0,
        createdAt: new Date(),
        lastUpdated: new Date()
      });

      setNewIA({
        iaName: '',
        district: '',
        contactPerson: '',
        contactPhone: '',
        contactEmail: ''
      });
      setShowAddIAModal(false);
      fetchDashboardData();
      alert('New IA added successfully!');
    } catch (error) {
      console.error('Error adding IA:', error);
      alert('Error adding IA. Please try again.');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="gov-dashboard-content">
        <div className="d-flex justify-content-center">
          <div className="text-center">
            <div className="gov-spinner mb-3"></div>
            <p className="text-muted">Loading State Dashboard...</p>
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
            <li className="breadcrumb-item active">State Dashboard - {stateData?.stateName}</li>
          </ol>
        </nav>
      </div>

      {/* Navigation Tabs */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="gov-card">
            <div className="gov-card-body p-3">
              <div className="d-flex gap-2">
                <button 
                  className={`btn ${
                    activeView === 'dashboard' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('dashboard')}
                >
                  📊 Dashboard Overview
                </button>
                <button 
                  className={`btn ${
                    activeView === 'uc-management' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('uc-management')}
                >
                  📋 UC Management
                </button>
                <button 
                  className={`btn ${
                    activeView === 'agency-management' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('agency-management')}
                >
                  🏢 Agency Management
                </button>
                <button className="btn btn-outline-secondary" disabled>
                  📈 Reports (Coming Soon)
                </button>
                <button className="btn btn-outline-secondary" disabled>
                  ⚙️ Settings (Coming Soon)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col">
          <h2 className="text-primary fw-bold mb-1">
            🏛️ {stateData?.stateName} State Dashboard
          </h2>
          <p className="text-muted">State-level PM-AJAY Program Management & Oversight</p>
        </div>
      </div>

      {/* State Stats Cards */}
      {stateData && (
        <div className="row mb-4">
          <div className="col-md-2 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className="gov-stat-number text-primary">🏛️ {stateData.totalDistricts}</div>
              <div className="gov-stat-label">Total Districts</div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className="gov-stat-number text-success">🏗️ {stateData.totalProjects}</div>
              <div className="gov-stat-label">Active Projects</div>
              <div className="mt-1">
                <small className="text-success">{stateData.completedProjects} completed</small> |
                <small className="text-warning ms-1">{stateData.ongoingProjects} ongoing</small>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className="gov-stat-number text-info">🏢 {stateData.totalIAs}</div>
              <div className="gov-stat-label">Implementing Agencies</div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className="gov-stat-number text-warning">⚡ {stateData.totalEAs}</div>
              <div className="gov-stat-label">Executing Agencies</div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className={`gov-stat-number ${
                stateData.fundUtilization >= 80 ? 'text-success' : 
                stateData.fundUtilization >= 60 ? 'text-warning' : 'text-danger'
              }`}>
                📈 {stateData.fundUtilization}%
              </div>
              <div className="gov-stat-label">Fund Utilization</div>
              <div className="mt-2">
                <div className="gov-progress">
                  <div 
                    className="gov-progress-bar" 
                    style={{ width: `${stateData.fundUtilization}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className="gov-stat-number text-dark" style={{ fontSize: '18px' }}>💰 {formatCurrency(stateData.totalBudget).replace('₹', '₹')}</div>
              <div className="gov-stat-label">Total Budget Allocated</div>
            </div>
          </div>
        </div>
      )}

      {/* Content based on active view */}
      {activeView === 'dashboard' && (
        <>
          {/* Quick Stats Summary */}
          <div className="row mb-4">
            <div className="col-12">
              <div className="gov-card gov-card-animate">
                <div className="gov-card-header">
                  <h5 className="gov-card-title">📊 Performance Overview</h5>
                </div>
                <div className="gov-card-body">
                  <div className="row text-center">
                    <div className="col-md-3">
                      <div className="border-end">
                        <h4 className="text-primary">{pendingUCs.length}</h4>
                        <small className="text-muted">Pending UCs</small>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="border-end">
                        <h4 className="text-success">{agencies.length}</h4>
                        <small className="text-muted">Active IAs</small>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="border-end">
                        <h4 className="text-info">{executingAgencies.length}</h4>
                        <small className="text-muted">Total EAs</small>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <h4 className={`${
                        stateData?.fundUtilization >= 80 ? 'text-success' : 
                        stateData?.fundUtilization >= 60 ? 'text-warning' : 'text-danger'
                      }`}>
                        {stateData?.fundUtilization}%
                      </h4>
                      <small className="text-muted">Utilization Rate</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activities */}
          <div className="row mb-4">
            <div className="col-md-8">
              <div className="gov-card gov-card-animate">
                <div className="gov-card-header">
                  <h5 className="gov-card-title">🔔 Recent Activities</h5>
                </div>
                <div className="gov-card-body">
                  <div className="timeline">
                    {pendingUCs.slice(0, 5).map((uc, index) => (
                      <div key={uc.id} className="timeline-item">
                        <div className="timeline-marker bg-primary"></div>
                        <div className="timeline-content">
                          <h6 className="mb-1">UC Submission - {uc.ucId}</h6>
                          <p className="text-muted mb-1">From: {uc.iaCode}</p>
                          <small className="text-muted">
                            Amount: {formatCurrency(uc.amountCertified)} • 
                            {uc.daysPending} days ago
                          </small>
                        </div>
                      </div>
                    ))}
                    {pendingUCs.length === 0 && (
                      <div className="text-center py-3">
                        <p className="text-muted">No recent activities</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="gov-card gov-card-animate">
                <div className="gov-card-header">
                  <h5 className="gov-card-title">⚠️ Attention Required</h5>
                </div>
                <div className="gov-card-body">
                  <div className="alert alert-warning">
                    <small>
                      <strong>{pendingUCs.filter(uc => uc.daysPending > 30).length}</strong> UCs pending >30 days
                    </small>
                  </div>
                  <div className="alert alert-info">
                    <small>
                      <strong>{pendingUCs.filter(uc => uc.daysPending > 15 && uc.daysPending <= 30).length}</strong> UCs in review period
                    </small>
                  </div>
                  <div className="alert alert-success">
                    <small>
                      <strong>{pendingUCs.filter(uc => uc.daysPending <= 15).length}</strong> UCs within SLA
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {activeView === 'uc-management' && (
        <div className="row">
          <div className="col-12 mb-4">
            <div className="gov-card gov-card-animate">
              <div className="gov-card-header">
                <h5 className="gov-card-title">📋 UC Approval Queue</h5>
                <div className="text-end">
                  <span className="badge bg-warning me-2">{pendingUCs.length} Pending</span>
                </div>
              </div>
              <div className="gov-card-body">
                {pendingUCs.length === 0 ? (
                  <div className="text-center py-5">
                    <div className="mb-3">✅</div>
                    <h6 className="text-muted">No Pending UCs</h6>
                    <p className="text-muted">All utilization certificates have been processed.</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table gov-table">
                      <thead>
                        <tr>
                          <th>UC Details</th>
                          <th>IA Information</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingUCs.map((uc) => (
                          <tr key={uc.id}>
                            <td>
                              <div>
                                <strong className="text-primary">{uc.ucId}</strong>
                                <br />
                                <small className="text-muted">
                                  Projects: {uc.projectsCovered?.join(', ') || 'N/A'}
                                </small>
                                <br />
                                <small className="text-muted">
                                  Submitted: {uc.submissionDate?.toDate().toLocaleDateString('en-IN')}
                                </small>
                              </div>
                            </td>
                            <td>
                              <div>
                                <strong>{uc.iaCode}</strong>
                                <br />
                                <small className="text-muted">Implementing Agency</small>
                              </div>
                            </td>
                            <td>
                              <div>
                                <strong className="text-success">{formatCurrency(uc.amountCertified)}</strong>
                              </div>
                            </td>
                            <td>
                              <div>
                                <span className={`badge ${
                                  uc.daysPending > 30 ? 'bg-danger' : 
                                  uc.daysPending > 15 ? 'bg-warning' : 'badge-gov-success'
                                }`}>
                                  {uc.daysPending} days pending
                                </span>
                                <br />
                                <small className={`${
                                  uc.daysPending > 30 ? 'text-danger' : 
                                  uc.daysPending > 15 ? 'text-warning' : 'text-success'
                                }`}>
                                  {uc.daysPending > 30 ? 'Overdue' : 
                                   uc.daysPending > 15 ? 'Due Soon' : 'On Track'}
                                </small>
                              </div>
                            </td>
                            <td>
                              <div className="btn-group-vertical btn-group-sm">
                                <button
                                  className="btn btn-gov-success btn-sm"
                                  onClick={() => handleUCApproval(uc.id, 'approve')}
                                >
                                  ✅ Approve
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleUCApproval(uc.id, 'reject')}
                                >
                                  ❌ Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeView === 'agency-management' && (
        <div className="row">
          <div className="col-md-8 mb-4">
            <div className="gov-card gov-card-animate">
              <div className="gov-card-header">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="gov-card-title mb-0">🏢 Implementing Agencies</h5>
                  <button
                    className="btn btn-gov-primary btn-sm"
                    onClick={() => setShowAddIAModal(true)}
                  >
                    ➕ Add New IA
                  </button>
                </div>
              </div>
              <div className="gov-card-body">
                {agencies.length === 0 ? (
                  <div className="text-center py-5">
                    <div className="mb-3">🏢</div>
                    <h6 className="text-muted">No Implementing Agencies</h6>
                    <p className="text-muted">Add your first IA to get started.</p>
                  </div>
                ) : (
                  <div className="row">
                    {agencies.map((ia) => {
                      const iaEAs = executingAgencies.filter(ea => ea.iaCode === ia.iaCode);
                      return (
                        <div key={ia.id} className="col-md-6 mb-3">
                          <div className="gov-card border">
                            <div className="gov-card-body">
                              <div className="d-flex justify-content-between align-items-start mb-2">
                                <div>
                                  <h6 className="fw-bold text-primary">{ia.iaName}</h6>
                                  <p className="text-muted mb-1">{ia.district}</p>
                                  <small className="text-muted">{ia.contactPerson}</small>
                                </div>
                                <span className="badge badge-gov-primary">{ia.iaCode}</span>
                              </div>
                              
                              <div className="row mt-3">
                                <div className="col-6">
                                  <div className="text-center">
                                    <h6 className="text-info">{ia.totalEAs || iaEAs.length}</h6>
                                    <small className="text-muted">EAs</small>
                                  </div>
                                </div>
                                <div className="col-6">
                                  <div className="text-center">
                                    <h6 className="text-success">{ia.projectCompletion || 0}%</h6>
                                    <small className="text-muted">Completion</small>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="mt-3">
                                <div className="gov-progress">
                                  <div 
                                    className="gov-progress-bar" 
                                    style={{ width: `${ia.projectCompletion || 0}%` }}
                                  ></div>
                                </div>
                                <div className="d-flex justify-content-between mt-2">
                                  <small className="text-muted">Funds: {formatCurrency(ia.fundsDistributed || 0)}</small>
                                  <small className="text-muted">Total: {formatCurrency(ia.totalFunds || 0)}</small>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="col-md-4 mb-4">
            <div className="gov-card gov-card-animate">
              <div className="gov-card-header">
                <h5 className="gov-card-title mb-0">⚡ Executing Agencies</h5>
              </div>
              <div className="gov-card-body">
                {executingAgencies.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-muted">No executing agencies registered</p>
                  </div>
                ) : (
                  <div className="list-group list-group-flush">
                    {executingAgencies.map(ea => (
                      <div key={ea.id} className="list-group-item px-0 border-0">
                        <div className="d-flex justify-content-between align-items-start">
                          <div>
                            <h6 className="mb-1">{ea.eaName}</h6>
                            <p className="mb-1 small text-muted">{ea.location?.address}</p>
                            <small className="text-muted">Under: {ea.iaCode}</small>
                          </div>
                          <div className="text-end">
                            <span className={`badge small ${
                              ea.complianceScore >= 90 ? 'badge-gov-success' : 
                              ea.complianceScore >= 80 ? 'bg-warning' : 'bg-danger'
                            }`}>
                              {ea.complianceScore}%
                            </span>
                            <br />
                            <small className="text-muted">{ea.workforce} staff</small>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New IA Modal */}
      {showAddIAModal && (
        <div className="modal show" style={{ display: 'block' }} tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title">🏢 Add New Implementing Agency</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowAddIAModal(false)}
                ></button>
              </div>
              <form onSubmit={handleAddIA}>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Agency Name <span className="text-danger">*</span></label>
                        <input
                          type="text"
                          className="form-control gov-form-control"
                          value={newIA.iaName}
                          onChange={(e) => setNewIA({ ...newIA, iaName: e.target.value })}
                          placeholder="Enter IA name"
                          required
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">District <span className="text-danger">*</span></label>
                        <input
                          type="text"
                          className="form-control gov-form-control"
                          value={newIA.district}
                          onChange={(e) => setNewIA({ ...newIA, district: e.target.value })}
                          placeholder="Enter district name"
                          required
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Contact Person <span className="text-danger">*</span></label>
                        <input
                          type="text"
                          className="form-control gov-form-control"
                          value={newIA.contactPerson}
                          onChange={(e) => setNewIA({ ...newIA, contactPerson: e.target.value })}
                          placeholder="Enter contact person name"
                          required
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Contact Phone <span className="text-danger">*</span></label>
                        <input
                          type="tel"
                          className="form-control gov-form-control"
                          value={newIA.contactPhone}
                          onChange={(e) => setNewIA({ ...newIA, contactPhone: e.target.value })}
                          placeholder="+91-XXXXXXXXXX"
                          required
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-3">
                    <label className="gov-form-label">Contact Email <span className="text-danger">*</span></label>
                    <input
                      type="email"
                      className="form-control gov-form-control"
                      value={newIA.contactEmail}
                      onChange={(e) => setNewIA({ ...newIA, contactEmail: e.target.value })}
                      placeholder="ia@example.gov.in"
                      required
                    />
                  </div>
                  
                  <div className="alert alert-info">
                    <small>
                      <strong>📋 Note:</strong> The IA Code will be automatically generated as IA-{user?.stateCode}-{String(agencies.length + 1).padStart(3, '0')}
                    </small>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAddIAModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gov-primary" disabled={loading}>
                    {loading ? 'Adding...' : '🏢 Add IA'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {showAddIAModal && <div className="modal-backdrop show"></div>}
    </div>
  );
};

export default StateDashboard;