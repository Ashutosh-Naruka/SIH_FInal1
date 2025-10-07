import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const EADashboard = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [eaData, setEaData] = useState(null);
  const [workOrders, setWorkOrders] = useState([]);
  const [evidenceSubmissions, setEvidenceSubmissions] = useState([]);
  const [fundAllocations, setFundAllocations] = useState([]);
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [evidenceForm, setEvidenceForm] = useState({
    evidenceType: 'Progress Photos',
    description: '',
    photos: '',
    videos: '',
    latitude: '',
    longitude: ''
  });

  useEffect(() => {
    if (user?.eaCode) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user?.eaCode) return;

    try {
      setLoading(true);

      // Fetch EA data
      const eaSnapshot = await getDocs(
        query(collection(db, 'executingAgencies'), where('eaCode', '==', user.eaCode))
      );
      if (!eaSnapshot.empty) {
        const eaDoc = eaSnapshot.docs[0];
        setEaData({ id: eaDoc.id, ...eaDoc.data() });
      }

      // Fetch work orders for this EA
      const woSnapshot = await getDocs(
        query(collection(db, 'workOrders'), where('eaCode', '==', user.eaCode))
      );
      const woData = woSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setWorkOrders(woData);

      // Fetch evidence submissions for this EA
      const evidenceSnapshot = await getDocs(
        query(collection(db, 'evidenceSubmissions'), where('eaCode', '==', user.eaCode))
      );
      const evidenceData = evidenceSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setEvidenceSubmissions(evidenceData);

      // Fetch fund allocations for this EA from IAs
      const allocationsSnapshot = await getDocs(
        query(collection(db, 'iaFundAllocations'), where('eaCode', '==', user.eaCode))
      );
      const allocationsData = allocationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setFundAllocations(allocationsData);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEvidenceSubmission = async (e) => {
    e.preventDefault();
    
    try {
      const photosArray = evidenceForm.photos ? evidenceForm.photos.split(',').map(p => p.trim()) : [];
      const videosArray = evidenceForm.videos ? evidenceForm.videos.split(',').map(v => v.trim()) : [];
      
      await addDoc(collection(db, 'evidenceSubmissions'), {
        projectId: selectedProject,
        eaCode: user.eaCode,
        submissionDate: new Date(),
        evidenceType: evidenceForm.evidenceType,
        photos: photosArray,
        videos: videosArray,
        description: evidenceForm.description,
        geoLocation: {
          latitude: parseFloat(evidenceForm.latitude) || 0,
          longitude: parseFloat(evidenceForm.longitude) || 0
        },
        status: 'Under Review',
        reviewedBy: null,
        createdAt: new Date()
      });

      // Create alert for IA
      await addDoc(collection(db, 'alerts'), {
        fromRole: 'EA',
        toRole: 'IA',
        recipientId: user.iaCode,
        message: `New evidence submitted for project ${selectedProject}`,
        timestamp: new Date(),
        priority: 'Medium',
        status: 'Unread',
        relatedProjectId: selectedProject,
        createdAt: new Date()
      });

      setEvidenceForm({
        evidenceType: 'Progress Photos',
        description: '',
        photos: '',
        videos: '',
        latitude: '',
        longitude: ''
      });
      setShowEvidenceModal(false);
      setSelectedProject(null);
      fetchDashboardData();
      alert('Evidence submitted successfully!');
    } catch (error) {
      console.error('Error submitting evidence:', error);
      alert('Error submitting evidence. Please try again.');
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
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-success';
      case 'pending': return 'bg-warning';
      case 'completed': return 'bg-primary';
      case 'approved': return 'bg-success';
      case 'under review': return 'bg-info';
      case 'rejected': return 'bg-danger';
      default: return 'bg-secondary';
    }
  };

  const getComplianceColor = (score) => {
    if (score >= 90) return 'text-success';
    if (score >= 80) return 'text-warning';
    return 'text-danger';
  };

  if (loading) {
    return (
      <div className="container-fluid p-4">
        <div className="d-flex justify-content-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-4">
      <div className="row mb-4">
        <div className="col">
          <h2 className="text-primary fw-bold">
            EA Dashboard - {eaData?.eaName}
          </h2>
          <p className="text-muted">
            {eaData?.location?.address} | Executing Agency Operations
          </p>
        </div>
      </div>

      {/* EA Stats Cards */}
      {eaData && (
        <div className="row mb-4">
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-primary text-white">
              <div className="card-body">
                <h3 className="card-title">{workOrders.length}</h3>
                <p className="card-text">Active Work Orders</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-info text-white">
              <div className="card-body">
                <h3 className="card-title">{evidenceSubmissions.length}</h3>
                <p className="card-text">Evidence Submissions</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-success text-white">
              <div className="card-body">
                <h3 className="card-title">{eaData.workforce}</h3>
                <p className="card-text">Total Workforce</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-warning text-white">
              <div className="card-body">
                <h3 className={`card-title ${getComplianceColor(eaData.complianceScore)}`}>
                  {eaData.complianceScore}%
                </h3>
                <p className="card-text">Compliance Score</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-dark text-white">
              <div className="card-body">
                <h5 className="card-title">{formatCurrency(eaData.allocatedBudget || 0)}</h5>
                <p className="card-text">Allocated Budget</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card text-center bg-secondary text-white">
              <div className="card-body">
                <h6 className="card-title">Specializations</h6>
                <p className="card-text small">
                  {eaData.specialization?.join(', ') || 'General Operations'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row">
        {/* Work Orders */}
        <div className="col-md-8 mb-4">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">Work Orders & Project Status</h5>
            </div>
            <div className="card-body">
              {workOrders.length === 0 ? (
                <p className="text-muted">No work orders assigned</p>
              ) : (
                <div className="table-responsive">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Project ID</th>
                        <th>Contract Value</th>
                        <th>Current Phase</th>
                        <th>Next Milestone</th>
                        <th>Fund Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workOrders.map((wo) => (
                        <tr key={wo.id}>
                          <td>
                            <strong>{wo.projectId}</strong>
                            <br />
                            <small className="text-muted">
                              Assigned: {wo.assignedDate?.toDate().toLocaleDateString()}
                            </small>
                          </td>
                          <td>{formatCurrency(wo.contractValue)}</td>
                          <td>
                            <span className={`badge ${getStatusColor(wo.status)}`}>
                              {wo.currentPhase}
                            </span>
                          </td>
                          <td>
                            <small>{wo.nextMilestone}</small>
                            <br />
                            <small className="text-muted">
                              Due: {wo.deadline?.toDate().toLocaleDateString()}
                            </small>
                          </td>
                          <td>
                            <span className={`badge ${wo.fundReleaseStatus === 'Released' ? 'bg-success' : 'bg-warning'}`}>
                              {wo.fundReleaseStatus}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn btn-outline-primary btn-sm"
                              onClick={() => {
                                setSelectedProject(wo.projectId);
                                setShowEvidenceModal(true);
                              }}
                            >
                              Submit Evidence
                            </button>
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

        {/* Fund Allocations from IA */}
        <div className="col-md-4 mb-4">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">💰 Fund Allocations from IA</h5>
            </div>
            <div className="card-body">
              {fundAllocations.length === 0 ? (
                <p className="text-muted">No fund allocations received yet</p>
              ) : (
                fundAllocations.slice(0, 3).map((allocation) => (
                  <div key={allocation.id} className="border rounded p-3 mb-3">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h6 className="fw-bold text-success">{formatCurrency(allocation.amount)}</h6>
                        <p className="mb-1 small text-muted">From: {allocation.iaName}</p>
                        <p className="mb-1 small">{allocation.purpose}</p>
                        <small className="text-muted">
                          {allocation.allocatedDate?.toDate().toLocaleDateString()}
                        </small>
                      </div>
                      <span className="badge bg-success">
                        {allocation.status}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="badge bg-info small">{allocation.component}</span>
                      <span className="badge bg-secondary small ms-1">{allocation.fiscalYear}</span>
                    </div>
                  </div>
                ))
              )}
              {fundAllocations.length > 3 && (
                <small className="text-muted">+ {fundAllocations.length - 3} more allocations</small>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Compliance Tracking */}
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header">
              <h5 className="card-title mb-0">Compliance & Performance Tracking</h5>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-3">
                  <div className="text-center p-3 border rounded">
                    <h4 className={getComplianceColor(eaData?.complianceScore || 0)}>
                      {eaData?.complianceScore || 0}%
                    </h4>
                    <small>Overall Compliance Score</small>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="text-center p-3 border rounded">
                    <h4 className="text-success">
                      {evidenceSubmissions.filter(e => e.status === 'Approved').length}
                    </h4>
                    <small>Approved Evidence</small>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="text-center p-3 border rounded">
                    <h4 className="text-warning">
                      {evidenceSubmissions.filter(e => e.status === 'Under Review').length}
                    </h4>
                    <small>Under Review</small>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="text-center p-3 border rounded">
                    <h4 className="text-info">
                      {workOrders.filter(wo => wo.status === 'Active').length}
                    </h4>
                    <small>Active Projects</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Evidence Submission Modal */}
      {showEvidenceModal && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Submit Evidence - {selectedProject}</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setShowEvidenceModal(false);
                    setSelectedProject(null);
                  }}
                ></button>
              </div>
              <form onSubmit={handleEvidenceSubmission}>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Evidence Type</label>
                      <select
                        className="form-control"
                        value={evidenceForm.evidenceType}
                        onChange={(e) => setEvidenceForm({ ...evidenceForm, evidenceType: e.target.value })}
                        required
                      >
                        <option value="Progress Photos">Progress Photos</option>
                        <option value="Site Survey">Site Survey</option>
                        <option value="Completion Certificate">Completion Certificate</option>
                        <option value="Quality Inspection">Quality Inspection</option>
                        <option value="Safety Compliance">Safety Compliance</option>
                      </select>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={evidenceForm.description}
                        onChange={(e) => setEvidenceForm({ ...evidenceForm, description: e.target.value })}
                        required
                        placeholder="Describe the evidence being submitted..."
                      />
                    </div>
                  </div>
                  
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Photo Filenames (comma-separated)</label>
                      <input
                        type="text"
                        className="form-control"
                        value={evidenceForm.photos}
                        onChange={(e) => setEvidenceForm({ ...evidenceForm, photos: e.target.value })}
                        placeholder="photo1.jpg, photo2.jpg, ..."
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Video Filenames (comma-separated)</label>
                      <input
                        type="text"
                        className="form-control"
                        value={evidenceForm.videos}
                        onChange={(e) => setEvidenceForm({ ...evidenceForm, videos: e.target.value })}
                        placeholder="video1.mp4, video2.mp4, ..."
                      />
                    </div>
                  </div>
                  
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Latitude</label>
                      <input
                        type="number"
                        step="any"
                        className="form-control"
                        value={evidenceForm.latitude}
                        onChange={(e) => setEvidenceForm({ ...evidenceForm, latitude: e.target.value })}
                        placeholder="19.0760"
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Longitude</label>
                      <input
                        type="number"
                        step="any"
                        className="form-control"
                        value={evidenceForm.longitude}
                        onChange={(e) => setEvidenceForm({ ...evidenceForm, longitude: e.target.value })}
                        placeholder="72.8777"
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowEvidenceModal(false);
                      setSelectedProject(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Submit Evidence
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EADashboard;