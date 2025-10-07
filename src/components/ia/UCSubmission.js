import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, query, where, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const UCSubmission = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [utilizationCerts, setUtilizationCerts] = useState([]);
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [ucForm, setUcForm] = useState({
    amountCertified: '',
    expenditureDetails: '',
    physicalProgress: '',
    financialProgress: '',
    challenges: '',
    nextQuarterPlan: '',
    supportingDocuments: ''
  });

  useEffect(() => {
    if (user?.iaCode) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch projects for this IA
      const projectsSnapshot = await getDocs(
        query(collection(db, 'projects'), where('iaCode', '==', user.iaCode))
      );
      const projectsData = projectsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProjects(projectsData);

      // Fetch existing UCs for this IA
      const ucsSnapshot = await getDocs(
        query(collection(db, 'utilizationCertificates'), where('iaCode', '==', user.iaCode))
      );
      const ucsData = ucsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUtilizationCerts(ucsData);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitUC = async (e) => {
    e.preventDefault();
    
    if (selectedProjects.length === 0 || !ucForm.amountCertified) {
      alert('Please select projects and enter amount certified');
      return;
    }

    try {
      const ucId = `UC-${user.stateCode}-${user.iaCode.split('-')[2]}-${new Date().getFullYear()}Q${Math.ceil((new Date().getMonth() + 1) / 3)}`;
      
      const ucData = {
        ucId: ucId,
        iaCode: user.iaCode,
        stateCode: user.stateCode,
        projectsCovered: selectedProjects.map(p => p.projectId),
        amountCertified: parseInt(ucForm.amountCertified),
        expenditureDetails: ucForm.expenditureDetails,
        physicalProgress: parseFloat(ucForm.physicalProgress) || 0,
        financialProgress: parseFloat(ucForm.financialProgress) || 0,
        challenges: ucForm.challenges,
        nextQuarterPlan: ucForm.nextQuarterPlan,
        supportingDocuments: ucForm.supportingDocuments,
        status: 'Pending Approval',
        submissionDate: new Date(),
        submittedBy: user.uid,
        daysPending: 0,
        approvalDate: null,
        createdAt: new Date(),
        lastUpdated: new Date()
      };

      // Add UC record
      await addDoc(collection(db, 'utilizationCertificates'), ucData);

      // Create alert for State Government
      await addDoc(collection(db, 'alerts'), {
        fromRole: 'IA',
        toRole: 'STATE',
        recipientId: user.stateCode,
        message: `Utilization Certificate ${ucId} submitted for approval - Amount: ₹${parseInt(ucForm.amountCertified).toLocaleString('en-IN')}`,
        timestamp: new Date(),
        priority: 'High',
        status: 'Unread',
        relatedProjectId: selectedProjects[0]?.projectId || null,
        createdAt: new Date()
      });

      alert('Utilization Certificate submitted successfully!');
      setShowSubmissionModal(false);
      setUcForm({
        amountCertified: '',
        expenditureDetails: '',
        physicalProgress: '',
        financialProgress: '',
        challenges: '',
        nextQuarterPlan: '',
        supportingDocuments: ''
      });
      setSelectedProjects([]);
      fetchData();

    } catch (error) {
      console.error('Error submitting UC:', error);
      alert('Error submitting UC. Please try again.');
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
      case 'approved': return 'success';
      case 'pending approval': return 'warning';
      case 'rejected': return 'danger';
      case 'under review': return 'info';
      default: return 'secondary';
    }
  };

  const toggleProjectSelection = (project) => {
    const isSelected = selectedProjects.some(p => p.id === project.id);
    if (isSelected) {
      setSelectedProjects(selectedProjects.filter(p => p.id !== project.id));
    } else {
      setSelectedProjects([...selectedProjects, project]);
    }
  };

  if (loading) {
    return (
      <div className="gov-dashboard-content">
        <div className="d-flex justify-content-center">
          <div className="gov-spinner"></div>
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
            <li className="breadcrumb-item"><a href="#">Dashboard</a></li>
            <li className="breadcrumb-item active">UC Submission</li>
          </ol>
        </nav>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-8">
          <h2 className="text-primary fw-bold mb-1">📋 Utilization Certificate Submission</h2>
          <p className="text-muted">Submit UCs to State Government for fund utilization reporting</p>
        </div>
        <div className="col-md-4 text-end">
          <button 
            className="btn btn-gov-primary btn-lg"
            onClick={() => setShowSubmissionModal(true)}
            disabled={projects.length === 0}
          >
            ➕ Submit New UC
          </button>
        </div>
      </div>

      {/* UC Statistics Cards */}
      <div className="row mb-4">
        <div className="col-md-3">
          <div className="gov-stat-card">
            <div className="gov-stat-number text-primary">{utilizationCerts.length}</div>
            <div className="gov-stat-label">Total UCs</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card">
            <div className="gov-stat-number text-success">
              {utilizationCerts.filter(uc => uc.status === 'Approved').length}
            </div>
            <div className="gov-stat-label">Approved</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card">
            <div className="gov-stat-number text-warning">
              {utilizationCerts.filter(uc => uc.status === 'Pending Approval').length}
            </div>
            <div className="gov-stat-label">Pending</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card">
            <div className="gov-stat-number text-info">
              {formatCurrency(utilizationCerts.reduce((sum, uc) => sum + (uc.amountCertified || 0), 0))}
            </div>
            <div className="gov-stat-label">Total Certified</div>
          </div>
        </div>
      </div>

      <div className="row">
        {/* Available Projects */}
        <div className="col-md-4 mb-4">
          <div className="gov-card">
            <div className="gov-card-header">
              <h5 className="gov-card-title">📊 Available Projects</h5>
            </div>
            <div className="gov-card-body">
              {projects.length === 0 ? (
                <p className="text-muted">No projects available for UC submission.</p>
              ) : (
                projects.map((project) => (
                  <div key={project.id} className="border rounded p-3 mb-3">
                    <h6 className="fw-bold text-primary">{project.projectName}</h6>
                    <p className="small text-muted mb-2">{project.description}</p>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="badge bg-info">{project.component}</span>
                      <strong className="text-success">{formatCurrency(project.totalBudget)}</strong>
                    </div>
                    <div className="mt-2">
                      <small className="text-muted">
                        Status: <span className={`badge bg-${project.status === 'Ongoing' ? 'warning' : 'success'}`}>
                          {project.status}
                        </span>
                      </small>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* UC Submissions History */}
        <div className="col-md-8 mb-4">
          <div className="gov-card">
            <div className="gov-card-header">
              <h5 className="gov-card-title">📈 UC Submission History</h5>
            </div>
            <div className="gov-card-body">
              <div className="table-responsive">
                <table className="table gov-table">
                  <thead>
                    <tr>
                      <th>UC ID</th>
                      <th>Projects</th>
                      <th>Amount Certified</th>
                      <th>Progress</th>
                      <th>Status</th>
                      <th>Submission Date</th>
                      <th>Days Pending</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {utilizationCerts
                      .sort((a, b) => (b.submissionDate?.toDate() || new Date()) - (a.submissionDate?.toDate() || new Date()))
                      .map((uc) => (
                        <tr key={uc.id}>
                          <td>
                            <strong className="text-primary">{uc.ucId}</strong>
                          </td>
                          <td>
                            <div>
                              {uc.projectsCovered?.map((projectId, idx) => (
                                <span key={idx} className="badge bg-light text-dark me-1 small">
                                  {projectId}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td>
                            <strong className="text-success">{formatCurrency(uc.amountCertified)}</strong>
                          </td>
                          <td>
                            <div className="small">
                              <div>Physical: <strong>{uc.physicalProgress}%</strong></div>
                              <div>Financial: <strong>{uc.financialProgress}%</strong></div>
                            </div>
                          </td>
                          <td>
                            <span className={`badge bg-${getStatusColor(uc.status)}`}>
                              {uc.status}
                            </span>
                          </td>
                          <td>
                            {uc.submissionDate?.toDate().toLocaleDateString('en-IN')}
                          </td>
                          <td>
                            <span className={`badge ${uc.daysPending > 30 ? 'bg-danger' : uc.daysPending > 15 ? 'bg-warning' : 'bg-success'}`}>
                              {Math.floor((new Date() - uc.submissionDate?.toDate()) / (1000 * 60 * 60 * 24))} days
                            </span>
                          </td>
                          <td>
                            <button 
                              className="btn btn-outline-info btn-sm"
                              onClick={() => alert('View details feature coming soon!')}
                            >
                              👁️ View
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {utilizationCerts.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-muted">No UCs submitted yet. Submit your first UC to get started.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* UC Submission Modal */}
      {showSubmissionModal && (
        <div className="modal show" style={{ display: 'block' }} tabIndex="-1">
          <div className="modal-dialog modal-xl">
            <div className="modal-content">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title">📋 Submit Utilization Certificate</h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white"
                  onClick={() => setShowSubmissionModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmitUC}>
                <div className="modal-body">
                  {/* Project Selection */}
                  <div className="mb-4">
                    <label className="gov-form-label">Select Projects to Include <span className="text-danger">*</span></label>
                    <div className="row">
                      {projects.map((project) => (
                        <div key={project.id} className="col-md-6 mb-2">
                          <div 
                            className={`border rounded p-3 cursor-pointer ${
                              selectedProjects.some(p => p.id === project.id) 
                                ? 'border-primary bg-light' 
                                : 'border-light'
                            }`}
                            onClick={() => toggleProjectSelection(project)}
                          >
                            <div className="form-check">
                              <input 
                                className="form-check-input" 
                                type="checkbox" 
                                checked={selectedProjects.some(p => p.id === project.id)}
                                onChange={() => toggleProjectSelection(project)}
                              />
                              <label className="form-check-label">
                                <strong>{project.projectName}</strong>
                                <br />
                                <small className="text-muted">{project.component}</small>
                                <br />
                                <small className="text-success">{formatCurrency(project.totalBudget)}</small>
                              </label>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Amount Certified (₹) <span className="text-danger">*</span></label>
                        <input 
                          type="number" 
                          className="form-control gov-form-control"
                          value={ucForm.amountCertified}
                          onChange={(e) => setUcForm({...ucForm, amountCertified: e.target.value})}
                          placeholder="Enter amount certified"
                          min="1"
                          required
                        />
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="mb-3">
                        <label className="gov-form-label">Physical Progress (%)</label>
                        <input 
                          type="number" 
                          className="form-control gov-form-control"
                          value={ucForm.physicalProgress}
                          onChange={(e) => setUcForm({...ucForm, physicalProgress: e.target.value})}
                          placeholder="0-100"
                          min="0"
                          max="100"
                        />
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="mb-3">
                        <label className="gov-form-label">Financial Progress (%)</label>
                        <input 
                          type="number" 
                          className="form-control gov-form-control"
                          value={ucForm.financialProgress}
                          onChange={(e) => setUcForm({...ucForm, financialProgress: e.target.value})}
                          placeholder="0-100"
                          min="0"
                          max="100"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="gov-form-label">Expenditure Details <span className="text-danger">*</span></label>
                    <textarea 
                      className="form-control gov-form-control"
                      rows="3"
                      value={ucForm.expenditureDetails}
                      onChange={(e) => setUcForm({...ucForm, expenditureDetails: e.target.value})}
                      placeholder="Provide detailed breakdown of expenditure..."
                      required
                    ></textarea>
                  </div>

                  <div className="mb-3">
                    <label className="gov-form-label">Challenges Faced</label>
                    <textarea 
                      className="form-control gov-form-control"
                      rows="2"
                      value={ucForm.challenges}
                      onChange={(e) => setUcForm({...ucForm, challenges: e.target.value})}
                      placeholder="Describe any challenges or issues encountered..."
                    ></textarea>
                  </div>

                  <div className="mb-3">
                    <label className="gov-form-label">Next Quarter Plan</label>
                    <textarea 
                      className="form-control gov-form-control"
                      rows="2"
                      value={ucForm.nextQuarterPlan}
                      onChange={(e) => setUcForm({...ucForm, nextQuarterPlan: e.target.value})}
                      placeholder="Outline plans for the next quarter..."
                    ></textarea>
                  </div>

                  <div className="mb-3">
                    <label className="gov-form-label">Supporting Documents</label>
                    <input 
                      type="text" 
                      className="form-control gov-form-control"
                      value={ucForm.supportingDocuments}
                      onChange={(e) => setUcForm({...ucForm, supportingDocuments: e.target.value})}
                      placeholder="List of supporting documents attached..."
                    />
                    <small className="form-text text-muted">
                      Note: File upload functionality will be implemented in future versions.
                    </small>
                  </div>

                  <div className="alert gov-alert-warning">
                    <strong>⚠️ Important:</strong> Once submitted, this UC will be sent to the State Government for approval. 
                    Ensure all information is accurate and complete.
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary"
                    onClick={() => setShowSubmissionModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gov-success">
                    📋 Submit UC
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {showSubmissionModal && <div className="modal-backdrop show"></div>}
    </div>
  );
};

export default UCSubmission;