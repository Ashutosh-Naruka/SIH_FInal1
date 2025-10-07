import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, query, where } from 'firebase/firestore';
import { db } from '../../config/firebase';

const IAFundAllocation = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [executingAgencies, setExecutingAgencies] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [iaData, setIaData] = useState(null);
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  const [selectedEA, setSelectedEA] = useState(null);
  const [allocationForm, setAllocationForm] = useState({
    amount: '',
    purpose: '',
    component: '',
    fiscalYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
    validityPeriod: '',
    remarks: ''
  });

  useEffect(() => {
    if (user?.iaCode) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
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

      // Fetch executing agencies under this IA
      const eaSnapshot = await getDocs(
        query(collection(db, 'executingAgencies'), where('iaCode', '==', user.iaCode))
      );
      const eaData = eaSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setExecutingAgencies(eaData);

      // Fetch existing fund allocations from this IA to EAs
      const allocationsSnapshot = await getDocs(
        query(collection(db, 'iaFundAllocations'), where('iaCode', '==', user.iaCode))
      );
      const allocationsData = allocationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAllocations(allocationsData);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAllocateFund = async (e) => {
    e.preventDefault();
    
    if (!selectedEA || !allocationForm.amount) {
      alert('Please select an EA and enter amount');
      return;
    }

    try {
      const allocationData = {
        iaCode: user.iaCode,
        iaName: iaData?.iaName,
        eaCode: selectedEA.eaCode,
        eaName: selectedEA.eaName,
        amount: parseInt(allocationForm.amount),
        purpose: allocationForm.purpose,
        component: allocationForm.component,
        fiscalYear: allocationForm.fiscalYear,
        validityPeriod: allocationForm.validityPeriod,
        remarks: allocationForm.remarks,
        status: 'Allocated',
        allocatedBy: user.uid,
        allocatedDate: new Date(),
        createdAt: new Date(),
        lastUpdated: new Date()
      };

      // Add fund allocation record
      await addDoc(collection(db, 'iaFundAllocations'), allocationData);

      // Update EA's allocated budget
      const eaDoc = doc(db, 'executingAgencies', selectedEA.id);
      const currentAllocatedBudget = selectedEA.allocatedBudget || 0;
      await updateDoc(eaDoc, {
        allocatedBudget: currentAllocatedBudget + parseInt(allocationForm.amount),
        lastUpdated: new Date()
      });

      // Create notification alert for EA
      await addDoc(collection(db, 'alerts'), {
        fromRole: 'IA',
        toRole: 'EA',
        recipientId: selectedEA.eaCode,
        message: `Fund allocation of ₹${parseInt(allocationForm.amount).toLocaleString('en-IN')} approved for ${allocationForm.purpose}`,
        timestamp: new Date(),
        priority: 'High',
        status: 'Unread',
        relatedProjectId: null,
        createdAt: new Date()
      });

      alert('Fund allocated to EA successfully!');
      setShowAllocationModal(false);
      setAllocationForm({
        amount: '',
        purpose: '',
        component: '',
        fiscalYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
        validityPeriod: '',
        remarks: ''
      });
      setSelectedEA(null);
      fetchData();

    } catch (error) {
      console.error('Error allocating funds:', error);
      alert('Error allocating funds. Please try again.');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const components = [
    'Infrastructure Development',
    'Medical Equipment',
    'Human Resources',
    'Training & Capacity Building',
    'IT Infrastructure',
    'Quality Improvement',
    'Emergency Response',
    'Monitoring & Evaluation'
  ];

  if (loading) {
    return (
      <div className="gov-dashboard-content">
        <div className="d-flex justify-content-center">
          <div className="text-center">
            <div className="gov-spinner mb-3"></div>
            <p className="text-muted">Loading Fund Allocation...</p>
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
            <li className="breadcrumb-item active">Fund Allocation to EAs</li>
          </ol>
        </nav>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-8">
          <h2 className="text-primary fw-bold mb-1">💰 Fund Allocation to EAs</h2>
          <p className="text-muted">Allocate funds from {iaData?.iaName} to Executing Agencies</p>
        </div>
        <div className="col-md-4 text-end">
          <button 
            className="btn btn-gov-primary btn-lg"
            onClick={() => setShowAllocationModal(true)}
          >
            ➕ Allocate Funds to EA
          </button>
        </div>
      </div>

      {/* EA Overview Cards */}
      <div className="row mb-4">
        {executingAgencies.map((ea) => (
          <div key={ea.id} className="col-md-4 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <h6 className="fw-bold text-primary">{ea.eaName}</h6>
                <span className={`badge ${ea.isActive ? 'badge-gov-primary' : 'bg-secondary'}`}>
                  {ea.eaCode}
                </span>
              </div>
              <div className="gov-stat-number">{formatCurrency(ea.allocatedBudget || 0)}</div>
              <div className="gov-stat-label">Allocated Budget</div>
              <div className="mt-2 pt-2 border-top">
                <small className="text-muted">
                  <span className="text-success">✓ {ea.currentProjects?.length || 0} Projects</span> | 
                  <span className="text-info ms-1">👥 {ea.workforce} Staff</span>
                </small>
              </div>
              <div className="mt-2">
                <div className="gov-progress">
                  <div 
                    className="gov-progress-bar" 
                    style={{ width: `${ea.complianceScore || 0}%` }}
                  ></div>
                </div>
                <small className="text-muted">{ea.complianceScore || 0}% Compliance Score</small>
              </div>
              <button 
                className="btn btn-gov-secondary btn-sm mt-2 w-100"
                onClick={() => {
                  setSelectedEA(ea);
                  setShowAllocationModal(true);
                }}
                disabled={!ea.isActive}
              >
                🎯 Allocate Funds
              </button>
            </div>
          </div>
        ))}
      </div>

      {executingAgencies.length === 0 && (
        <div className="row mb-4">
          <div className="col-12">
            <div className="alert alert-info">
              <h5 className="alert-heading">No Executing Agencies Found</h5>
              <p>No executing agencies are currently registered under your IA. Please contact your administrator to register EAs.</p>
            </div>
          </div>
        </div>
      )}

      {/* Recent Allocations */}
      <div className="row">
        <div className="col-12">
          <div className="gov-card">
            <div className="gov-card-header">
              <h5 className="gov-card-title">📈 Recent Fund Allocations to EAs</h5>
            </div>
            <div className="gov-card-body">
              <div className="table-responsive">
                <table className="table gov-table">
                  <thead>
                    <tr>
                      <th>EA Name</th>
                      <th>Amount</th>
                      <th>Component</th>
                      <th>Purpose</th>
                      <th>Fiscal Year</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allocations
                      .sort((a, b) => (b.allocatedDate?.toDate() || new Date()) - (a.allocatedDate?.toDate() || new Date()))
                      .slice(0, 10)
                      .map((allocation) => (
                        <tr key={allocation.id}>
                          <td>
                            <strong>{allocation.eaName}</strong>
                            <br />
                            <small className="text-muted">{allocation.eaCode}</small>
                          </td>
                          <td>
                            <strong className="text-success">{formatCurrency(allocation.amount)}</strong>
                          </td>
                          <td>
                            <span className="badge bg-info">{allocation.component}</span>
                          </td>
                          <td>{allocation.purpose}</td>
                          <td>
                            <span className="badge badge-gov-primary">{allocation.fiscalYear}</span>
                          </td>
                          <td>
                            <span className="badge bg-success">{allocation.status}</span>
                          </td>
                          <td>
                            {allocation.allocatedDate?.toDate().toLocaleDateString('en-IN')}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {allocations.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-muted">No fund allocations yet. Start by allocating funds to your executing agencies.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fund Allocation Modal */}
      {showAllocationModal && (
        <div className="modal show" style={{ display: 'block' }} tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title">💰 Allocate Funds {selectedEA && `to ${selectedEA.eaName}`}</h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white"
                  onClick={() => {
                    setShowAllocationModal(false);
                    setSelectedEA(null);
                  }}
                ></button>
              </div>
              <form onSubmit={handleAllocateFund}>
                <div className="modal-body">
                  {!selectedEA && (
                    <div className="mb-3">
                      <label className="gov-form-label">Select Executing Agency</label>
                      <select 
                        className="form-select gov-form-control"
                        onChange={(e) => {
                          const ea = executingAgencies.find(ea => ea.id === e.target.value);
                          setSelectedEA(ea);
                        }}
                        required
                      >
                        <option value="">Choose EA...</option>
                        {executingAgencies.filter(ea => ea.isActive).map(ea => (
                          <option key={ea.id} value={ea.id}>
                            {ea.eaName} ({ea.eaCode})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Amount (₹) <span className="text-danger">*</span></label>
                        <input 
                          type="number" 
                          className="form-control gov-form-control"
                          value={allocationForm.amount}
                          onChange={(e) => setAllocationForm({...allocationForm, amount: e.target.value})}
                          placeholder="Enter amount in rupees"
                          min="1"
                          required
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Component <span className="text-danger">*</span></label>
                        <select 
                          className="form-select gov-form-control"
                          value={allocationForm.component}
                          onChange={(e) => setAllocationForm({...allocationForm, component: e.target.value})}
                          required
                        >
                          <option value="">Select Component...</option>
                          {components.map(comp => (
                            <option key={comp} value={comp}>{comp}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Fiscal Year</label>
                        <select 
                          className="form-select gov-form-control"
                          value={allocationForm.fiscalYear}
                          onChange={(e) => setAllocationForm({...allocationForm, fiscalYear: e.target.value})}
                        >
                          <option value="2024-2025">2024-2025</option>
                          <option value="2025-2026">2025-2026</option>
                          <option value="2026-2027">2026-2027</option>
                        </select>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="gov-form-label">Validity Period</label>
                        <select 
                          className="form-select gov-form-control"
                          value={allocationForm.validityPeriod}
                          onChange={(e) => setAllocationForm({...allocationForm, validityPeriod: e.target.value})}
                        >
                          <option value="">Select validity...</option>
                          <option value="6 months">6 months</option>
                          <option value="1 year">1 year</option>
                          <option value="2 years">2 years</option>
                          <option value="3 years">3 years</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="gov-form-label">Purpose <span className="text-danger">*</span></label>
                    <input 
                      type="text" 
                      className="form-control gov-form-control"
                      value={allocationForm.purpose}
                      onChange={(e) => setAllocationForm({...allocationForm, purpose: e.target.value})}
                      placeholder="Enter purpose of allocation"
                      required
                    />
                  </div>

                  <div className="mb-3">
                    <label className="gov-form-label">Remarks</label>
                    <textarea 
                      className="form-control gov-form-control"
                      rows="3"
                      value={allocationForm.remarks}
                      onChange={(e) => setAllocationForm({...allocationForm, remarks: e.target.value})}
                      placeholder="Additional remarks or conditions..."
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowAllocationModal(false);
                      setSelectedEA(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gov-success">
                    💰 Allocate Funds to EA
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {showAllocationModal && <div className="modal-backdrop show"></div>}
    </div>
  );
};

export default IAFundAllocation;