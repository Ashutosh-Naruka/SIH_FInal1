import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, doc, query, where } from 'firebase/firestore';
import { db } from '../../config/firebase';

const FundAllocation = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [states, setStates] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [showAllocationModal, setShowAllocationModal] = useState(false);
  const [selectedState, setSelectedState] = useState(null);
  const [allocationForm, setAllocationForm] = useState({
    amount: '',
    purpose: '',
    component: '',
    fiscalYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
    validityPeriod: '',
    remarks: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch states data
      const statesSnapshot = await getDocs(collection(db, 'states'));
      const statesData = statesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStates(statesData);

      // Fetch existing fund allocations
      const allocationsSnapshot = await getDocs(collection(db, 'fundAllocations'));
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
    
    if (!selectedState || !allocationForm.amount) {
      alert('Please select a state and enter amount');
      return;
    }

    try {
      const allocationData = {
        stateCode: selectedState.stateCode,
        stateName: selectedState.stateName,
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
      await addDoc(collection(db, 'fundAllocations'), allocationData);

      // Update state's total budget
      const stateDoc = doc(db, 'states', selectedState.id);
      await updateDoc(stateDoc, {
        totalBudget: selectedState.totalBudget + parseInt(allocationForm.amount),
        lastUpdated: new Date()
      });

      // Create notification alert for state
      await addDoc(collection(db, 'alerts'), {
        fromRole: 'CENTRAL',
        toRole: 'STATE',
        recipientId: selectedState.stateCode,
        message: `Fund allocation of ₹${parseInt(allocationForm.amount).toLocaleString('en-IN')} approved for ${allocationForm.purpose}`,
        timestamp: new Date(),
        priority: 'High',
        status: 'Unread',
        relatedProjectId: null,
        createdAt: new Date()
      });

      alert('Fund allocated successfully!');
      setShowAllocationModal(false);
      setAllocationForm({
        amount: '',
        purpose: '',
        component: '',
        fiscalYear: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1),
        validityPeriod: '',
        remarks: ''
      });
      setSelectedState(null);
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
            <li className="breadcrumb-item active">Fund Allocation</li>
          </ol>
        </nav>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-8">
          <h2 className="text-primary fw-bold mb-1">💰 Fund Allocation Management</h2>
          <p className="text-muted">Allocate funds to State Governments for PM-AJAY implementation</p>
        </div>
        <div className="col-md-4 text-end">
          <button 
            className="btn btn-gov-primary btn-lg"
            onClick={() => setShowAllocationModal(true)}
          >
            ➕ Allocate Funds
          </button>
        </div>
      </div>

      {/* States Overview Cards */}
      <div className="row mb-4">
        {states.map((state) => (
          <div key={state.id} className="col-md-4 mb-3">
            <div className="gov-stat-card gov-card-animate">
              <div className="d-flex justify-content-between align-items-start mb-2">
                <h6 className="fw-bold text-primary">{state.stateName}</h6>
                <span className="badge badge-gov-primary">{state.stateCode}</span>
              </div>
              <div className="gov-stat-number">{formatCurrency(state.totalBudget)}</div>
              <div className="gov-stat-label">Current Budget</div>
              <div className="mt-2 pt-2 border-top">
                <small className="text-muted">
                  <span className="text-success">✓ {state.totalProjects} Projects</span> | 
                  <span className="text-info ms-1">📍 {state.totalDistricts} Districts</span>
                </small>
              </div>
              <div className="mt-2">
                <div className="gov-progress">
                  <div 
                    className="gov-progress-bar" 
                    style={{ width: `${state.fundUtilization}%` }}
                  ></div>
                </div>
                <small className="text-muted">{state.fundUtilization}% Utilization</small>
              </div>
              <button 
                className="btn btn-gov-secondary btn-sm mt-2 w-100"
                onClick={() => {
                  setSelectedState(state);
                  setShowAllocationModal(true);
                }}
              >
                🎯 Allocate Funds
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Allocations */}
      <div className="row">
        <div className="col-12">
          <div className="gov-card">
            <div className="gov-card-header">
              <h5 className="gov-card-title">📈 Recent Fund Allocations</h5>
            </div>
            <div className="gov-card-body">
              <div className="table-responsive">
                <table className="table gov-table">
                  <thead>
                    <tr>
                      <th>State</th>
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
                            <strong>{allocation.stateName}</strong>
                            <br />
                            <small className="text-muted">{allocation.stateCode}</small>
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
                  <p className="text-muted">No fund allocations yet. Start by allocating funds to states.</p>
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
                <h5 className="modal-title">💰 Allocate Funds {selectedState && `to ${selectedState.stateName}`}</h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white"
                  onClick={() => {
                    setShowAllocationModal(false);
                    setSelectedState(null);
                  }}
                ></button>
              </div>
              <form onSubmit={handleAllocateFund}>
                <div className="modal-body">
                  {!selectedState && (
                    <div className="mb-3">
                      <label className="gov-form-label">Select State</label>
                      <select 
                        className="form-select gov-form-control"
                        onChange={(e) => {
                          const state = states.find(s => s.id === e.target.value);
                          setSelectedState(state);
                        }}
                        required
                      >
                        <option value="">Choose State...</option>
                        {states.map(state => (
                          <option key={state.id} value={state.id}>
                            {state.stateName} ({state.stateCode})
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
                      setSelectedState(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-gov-success">
                    💰 Allocate Funds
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

export default FundAllocation;