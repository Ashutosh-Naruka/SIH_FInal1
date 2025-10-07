import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import UCSubmission from '../ia/UCSubmission';
import IAFundAllocation from '../ia/IAFundAllocation';
import IAReports from '../ia/IAReports';
import IASettings from '../ia/IASettings';

const IADashboard = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [iaData, setIaData] = useState(null);
  const [utilizationCerts, setUtilizationCerts] = useState([]);
  const [executingAgencies, setExecutingAgencies] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [editingUC, setEditingUC] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');

  useEffect(() => {
    if (user?.iaCode) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user?.iaCode) return;

    try {
      setLoading(true);

      // Fetch IA data
      const iaSnapshot = await getDocs(
        query(collection(db, 'implementingAgencies'), where('iaCode', '==', user.iaCode))
      );
      if (!iaSnapshot.empty) {
        const iaDoc = iaSnapshot.docs[0];
        setIaData({ id: iaDoc.id, ...iaDoc.data() });
      }

      // Fetch utilization certificates for this IA
      const ucsSnapshot = await getDocs(
        query(collection(db, 'utilizationCertificates'), where('iaCode', '==', user.iaCode))
      );
      const ucsData = ucsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUtilizationCerts(ucsData);

      // Fetch executing agencies under this IA
      const eaSnapshot = await getDocs(
        query(collection(db, 'executingAgencies'), where('iaCode', '==', user.iaCode))
      );
      const eaData = eaSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setExecutingAgencies(eaData);

      // Fetch work orders for this IA
      const woSnapshot = await getDocs(
        query(collection(db, 'workOrders'), where('iaCode', '==', user.iaCode))
      );
      const woData = woSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setWorkOrders(woData);

      // Fetch projects for this IA
      const projectsSnapshot = await getDocs(
        query(collection(db, 'projects'), where('iaCode', '==', user.iaCode))
      );
      const projectsData = projectsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProjects(projectsData);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUCUpdate = async (ucId, updates) => {
    try {
      const ucRef = doc(db, 'utilizationCertificates', ucId);
      await updateDoc(ucRef, {
        ...updates,
        lastUpdated: new Date()
      });

      fetchDashboardData();
      setEditingUC(null);
      alert('UC updated successfully!');
    } catch (error) {
      console.error('Error updating UC:', error);
      alert('Error updating UC. Please try again.');
    }
  };

  const handleWorkOrderAssignment = async (projectId, eaCode) => {
    try {
      await addDoc(collection(db, 'workOrders'), {
        projectId,
        eaCode,
        iaCode: user.iaCode,
        contractValue: Math.floor(Math.random() * 100000000) + 50000000, // Random contract value for demo
        status: 'Active',
        nextMilestone: 'Project Initiation',
        fundReleaseStatus: 'Pending',
        component: 'Healthcare Infrastructure',
        assignedDate: new Date(),
        deadline: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        currentPhase: 'Phase 1',
        createdAt: new Date(),
        lastUpdated: new Date()
      });

      // Create alert for EA
      await addDoc(collection(db, 'alerts'), {
        fromRole: 'IA',
        toRole: 'EA',
        recipientId: eaCode,
        message: `New work order assigned for project ${projectId}`,
        timestamp: new Date(),
        priority: 'Medium',
        status: 'Unread',
        relatedProjectId: projectId,
        createdAt: new Date()
      });

      fetchDashboardData();
      alert('Work order assigned successfully!');
    } catch (error) {
      console.error('Error assigning work order:', error);
      alert('Error assigning work order. Please try again.');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'approved': return 'bg-success';
      case 'pending approval': return 'bg-warning';
      case 'rejected': return 'bg-danger';
      default: return 'bg-secondary';
    }
  };

  if (loading) {
    return (
      <div className="gov-dashboard-content">
        <div className="d-flex justify-content-center">
          <div className="text-center">
            <div className="gov-spinner mb-3"></div>
            <p className="text-muted">Loading IA Dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show UC Submission component if selected
  if (activeView === 'uc-submission') {
    return <UCSubmission user={user} />;
  }

  // Show Fund Allocation component if selected
  if (activeView === 'fund-allocation') {
    return <IAFundAllocation user={user} />;
  }

  // Show Reports component if selected
  if (activeView === 'reports') {
    return <IAReports user={user} />;
  }

  // Show Settings component if selected
  if (activeView === 'settings') {
    return <IASettings user={user} />;
  }

  return (
    <div className="gov-dashboard-content">
      {/* Breadcrumb */}
      <div className="gov-breadcrumb">
        <nav aria-label="breadcrumb">
          <ol className="breadcrumb">
            <li className="breadcrumb-item active">IA Dashboard - {iaData?.iaName}</li>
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
                    activeView === 'uc-submission' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('uc-submission')}
                >
                  📋 Submit UC
                </button>
                <button 
                  className={`btn ${
                    activeView === 'fund-allocation' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('fund-allocation')}
                >
                  💰 Allocate Funds to EAs
                </button>
                <button 
                  className={`btn ${
                    activeView === 'reports' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('reports')}
                >
                  📈 Reports
                </button>
                <button 
                  className={`btn ${
                    activeView === 'settings' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('settings')}
                >
                  ⚙️ Settings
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
            🏢 IA Dashboard - {iaData?.iaName}
          </h2>
          <p className="text-muted">
            {iaData?.district}, {user.stateCode} | Implementing Agency Management
          </p>
        </div>
      </div>

      {/* IA Stats Cards */}
      {iaData && (
        <div className="row mb-4">
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-info text-white">
              <div className="card-body">
                <h3 className="card-title">{iaData.totalEAs}</h3>
                <p className="card-text">Executing Agencies</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-warning text-white">
              <div className="card-body">
                <h3 className="card-title">{workOrders.length}</h3>
                <p className="card-text">Work Orders</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-success text-white">
              <div className="card-body">
                <h3 className="card-title">{iaData.projectCompletion}%</h3>
                <p className="card-text">Project Completion</p>
              </div>
            </div>
          </div>
          <div className="col-md-3 mb-3">
            <div className="card text-center bg-primary text-white">
              <div className="card-body">
                <h5 className="card-title">{formatCurrency(iaData.fundsDistributed)}</h5>
                <p className="card-text">Funds Distributed</p>
              </div>
            </div>
          </div>
          <div className="col-md-3 mb-3">
            <div className="card text-center bg-dark text-white">
              <div className="card-body">
                <h5 className="card-title">{formatCurrency(iaData.totalFunds)}</h5>
                <p className="card-text">Total Allocated</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row">
        {/* UC Tracking Table */}
        <div className="col-md-7 mb-4">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">UC Tracking & Management</h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>UC ID</th>
                      <th>Amount Certified</th>
                      <th>Status</th>
                      <th>Days Pending</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {utilizationCerts.map((uc) => (
                      <tr key={uc.id}>
                        <td>
                          <strong>{uc.ucId}</strong>
                          <br />
                          <small className="text-muted">
                            {uc.projectsCovered?.join(', ')}
                          </small>
                        </td>
                        <td>
                          {editingUC === uc.id ? (
                            <input
                              type="number"
                              className="form-control form-control-sm"
                              defaultValue={uc.amountCertified}
                              id={`amount-${uc.id}`}
                            />
                          ) : (
                            formatCurrency(uc.amountCertified)
                          )}
                        </td>
                        <td>
                          <span className={`badge ${getStatusColor(uc.status)}`}>
                            {uc.status}
                          </span>
                          <br />
                          <small className="text-muted">
                            {uc.submissionDate?.toDate().toLocaleDateString()}
                          </small>
                        </td>
                        <td>
                          <span className={`badge ${uc.daysPending > 30 ? 'bg-danger' : uc.daysPending > 15 ? 'bg-warning' : 'bg-success'}`}>
                            {uc.daysPending} days
                          </span>
                        </td>
                        <td>
                          {editingUC === uc.id ? (
                            <div className="btn-group-vertical btn-group-sm">
                              <button
                                className="btn btn-success btn-sm"
                                onClick={() => {
                                  const newAmount = document.getElementById(`amount-${uc.id}`).value;
                                  handleUCUpdate(uc.id, { amountCertified: parseInt(newAmount) });
                                }}
                              >
                                Save
                              </button>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => setEditingUC(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => setEditingUC(uc.id)}
                              disabled={uc.status !== 'Pending Approval'}
                            >
                              Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* EA Management */}
        <div className="col-md-5 mb-4">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">Executing Agencies</h5>
            </div>
            <div className="card-body">
              {executingAgencies.map((ea) => (
                <div key={ea.id} className="border rounded p-3 mb-3">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <h6 className="fw-bold">{ea.eaName}</h6>
                      <p className="mb-1 small text-muted">{ea.location.address}</p>
                      <p className="mb-1 small">
                        <span className="text-info">Workforce:</span> {ea.workforce} | 
                        <span className="text-success ms-2">Compliance:</span> {ea.complianceScore}%
                      </p>
                      <div className="mb-2">
                        {ea.specialization?.map((spec, idx) => (
                          <span key={idx} className="badge bg-light text-dark me-1 small">
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className={`badge ${ea.isActive ? 'bg-success' : 'bg-secondary'}`}>
                      {ea.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  
                  <div className="mt-2">
                    <small className="fw-bold">Current Projects:</small>
                    <div className="d-flex flex-wrap gap-1 mt-1">
                      {ea.currentProjects?.length > 0 ? (
                        ea.currentProjects.map((proj, idx) => (
                          <span key={idx} className="badge bg-primary small">
                            {proj}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted small">No active projects</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Work Order Distribution */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">Work Order Distribution</h5>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-6">
                  <h6>Available Projects</h6>
                  <div className="list-group">
                    {projects.map((project) => (
                      <div key={project.id} className="list-group-item">
                        <div className="d-flex justify-content-between">
                          <div>
                            <h6 className="mb-1">{project.projectName}</h6>
                            <p className="mb-1 small text-muted">{project.description}</p>
                            <small>Budget: {formatCurrency(project.totalBudget)}</small>
                          </div>
                          <div className="dropdown">
                            <button
                              className="btn btn-outline-primary btn-sm dropdown-toggle"
                              type="button"
                              data-bs-toggle="dropdown"
                            >
                              Assign to EA
                            </button>
                            <ul className="dropdown-menu">
                              {executingAgencies.map((ea) => (
                                <li key={ea.id}>
                                  <button
                                    className="dropdown-item"
                                    onClick={() => handleWorkOrderAssignment(project.projectId, ea.eaCode)}
                                  >
                                    {ea.eaName}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="col-md-6">
                  <h6>Active Work Orders</h6>
                  <div className="list-group">
                    {workOrders.map((wo) => (
                      <div key={wo.id} className="list-group-item">
                        <div className="d-flex justify-content-between">
                          <div>
                            <h6 className="mb-1">Project: {wo.projectId}</h6>
                            <p className="mb-1 small">
                              <span className="fw-bold">EA:</span> {wo.eaCode}
                            </p>
                            <p className="mb-1 small">
                              <span className="fw-bold">Value:</span> {formatCurrency(wo.contractValue)}
                            </p>
                            <small>Phase: {wo.currentPhase} | Next: {wo.nextMilestone}</small>
                          </div>
                          <div>
                            <span className={`badge ${wo.status === 'Active' ? 'bg-success' : 'bg-warning'}`}>
                              {wo.status}
                            </span>
                            <br />
                            <span className={`badge mt-1 ${wo.fundReleaseStatus === 'Released' ? 'bg-info' : 'bg-warning'}`}>
                              {wo.fundReleaseStatus}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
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

export default IADashboard;