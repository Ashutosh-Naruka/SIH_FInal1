import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';

const Reports = ({ user }) => {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState({
    states: [],
    fundAllocations: [],
    iaFundAllocations: [],
    utilizationCertificates: [],
    projects: [],
    workOrders: []
  });
  const [selectedReport, setSelectedReport] = useState('fund-utilization');
  const [filters, setFilters] = useState({
    dateRange: '6months',
    state: 'all',
    component: 'all',
    status: 'all'
  });
  const [generatedReports, setGeneratedReports] = useState([]);

  useEffect(() => {
    fetchReportData();
  }, [filters]);

  const fetchReportData = async () => {
    try {
      setLoading(true);

      const [statesSnap, fundAllocSnap, iaFundAllocSnap, ucsSnap, projectsSnap, workOrdersSnap] = await Promise.all([
        getDocs(collection(db, 'states')),
        getDocs(collection(db, 'fundAllocations')),
        getDocs(collection(db, 'iaFundAllocations')),
        getDocs(collection(db, 'utilizationCertificates')),
        getDocs(collection(db, 'projects')),
        getDocs(collection(db, 'workOrders'))
      ]);

      setReportData({
        states: statesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        fundAllocations: fundAllocSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        iaFundAllocations: iaFundAllocSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        utilizationCertificates: ucsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        projects: projectsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        workOrders: workOrdersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      });

    } catch (error) {
      console.error('Error fetching report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const generateReport = (reportType) => {
    const reportId = `RPT-${Date.now()}`;
    const timestamp = new Date().toLocaleDateString('en-IN');
    
    const newReport = {
      id: reportId,
      type: reportType,
      timestamp: timestamp,
      filters: { ...filters },
      status: 'Generated'
    };

    setGeneratedReports(prev => [newReport, ...prev.slice(0, 9)]);
    alert(`Report ${reportId} generated successfully! You can download it from the Generated Reports section.`);
  };

  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) {
      alert('No data to export');
      return;
    }

    const csvContent = [
      Object.keys(data[0]).join(','),
      ...data.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  // Report generation functions
  const getFundUtilizationReport = () => {
    const { states, fundAllocations } = reportData;
    return states.map(state => {
      const stateAllocations = fundAllocations.filter(alloc => alloc.stateCode === state.stateCode);
      const totalAllocated = stateAllocations.reduce((sum, alloc) => sum + (alloc.amount || 0), 0);
      
      return {
        'State Name': state.stateName,
        'State Code': state.stateCode,
        'Total Budget': formatCurrency(state.totalBudget),
        'Fund Utilization (%)': state.fundUtilization,
        'Allocated Amount': formatCurrency(totalAllocated),
        'Total Projects': state.totalProjects,
        'Completed Projects': state.completedProjects,
        'Ongoing Projects': state.ongoingProjects,
        'Total IAs': state.totalIAs,
        'Total EAs': state.totalEAs
      };
    });
  };

  const getProjectPerformanceReport = () => {
    const { projects, workOrders } = reportData;
    return projects.map(project => {
      const projectWorkOrders = workOrders.filter(wo => wo.projectId === project.projectId);
      const totalContractValue = projectWorkOrders.reduce((sum, wo) => sum + (wo.contractValue || 0), 0);
      
      return {
        'Project ID': project.projectId,
        'Project Name': project.projectName,
        'State': project.stateCode,
        'IA Code': project.iaCode,
        'Total Budget': formatCurrency(project.totalBudget),
        'Contract Value': formatCurrency(totalContractValue),
        'Status': project.status,
        'Beneficiaries': project.beneficiaries,
        'Expected Completion': project.expectedCompletion?.toDate().toLocaleDateString('en-IN') || 'N/A',
        'Work Orders': projectWorkOrders.length
      };
    });
  };

  const getFinancialSummaryReport = () => {
    const { states, fundAllocations, iaFundAllocations, utilizationCertificates } = reportData;
    
    const totalNationalBudget = states.reduce((sum, state) => sum + (state.totalBudget || 0), 0);
    const totalAllocated = fundAllocations.reduce((sum, alloc) => sum + (alloc.amount || 0), 0);
    const totalDistributed = iaFundAllocations.reduce((sum, alloc) => sum + (alloc.amount || 0), 0);
    const totalCertified = utilizationCertificates.reduce((sum, uc) => sum + (uc.amountCertified || 0), 0);

    return [{
      'Metric': 'National Budget',
      'Amount': formatCurrency(totalNationalBudget),
      'Percentage': '100%'
    }, {
      'Metric': 'Central Allocations',
      'Amount': formatCurrency(totalAllocated),
      'Percentage': `${((totalAllocated / totalNationalBudget) * 100).toFixed(1)}%`
    }, {
      'Metric': 'IA Distributions',
      'Amount': formatCurrency(totalDistributed),
      'Percentage': `${((totalDistributed / totalAllocated) * 100).toFixed(1)}%`
    }, {
      'Metric': 'UC Certified',
      'Amount': formatCurrency(totalCertified),
      'Percentage': `${((totalCertified / totalDistributed) * 100).toFixed(1)}%`
    }, {
      'Metric': 'Pending Certification',
      'Amount': formatCurrency(totalDistributed - totalCertified),
      'Percentage': `${(((totalDistributed - totalCertified) / totalDistributed) * 100).toFixed(1)}%`
    }];
  };

  const getAgencyPerformanceReport = () => {
    const { states } = reportData;
    return states.map(state => ({
      'State': state.stateName,
      'State Code': state.stateCode,
      'Total IAs': state.totalIAs,
      'Total EAs': state.totalEAs,
      'IA-EA Ratio': state.totalIAs > 0 ? (state.totalEAs / state.totalIAs).toFixed(2) : '0',
      'Fund Utilization': `${state.fundUtilization}%`,
      'Projects per IA': state.totalIAs > 0 ? (state.totalProjects / state.totalIAs).toFixed(1) : '0',
      'Completion Rate': `${((state.completedProjects / state.totalProjects) * 100).toFixed(1)}%`,
      'Performance Rating': state.fundUtilization >= 80 ? 'Excellent' : 
                           state.fundUtilization >= 60 ? 'Good' : 'Needs Improvement'
    }));
  };

  const renderReportContent = () => {
    let reportData, reportTitle;

    switch (selectedReport) {
      case 'fund-utilization':
        reportData = getFundUtilizationReport();
        reportTitle = 'Fund Utilization Report';
        break;
      case 'project-performance':
        reportData = getProjectPerformanceReport();
        reportTitle = 'Project Performance Report';
        break;
      case 'financial-summary':
        reportData = getFinancialSummaryReport();
        reportTitle = 'Financial Summary Report';
        break;
      case 'agency-performance':
        reportData = getAgencyPerformanceReport();
        reportTitle = 'Agency Performance Report';
        break;
      default:
        reportData = [];
        reportTitle = 'Select a Report';
    }

    if (!reportData || reportData.length === 0) {
      return (
        <div className="text-center py-5">
          <p className="text-muted">No data available for the selected report and filters.</p>
        </div>
      );
    }

    const columns = Object.keys(reportData[0]);

    return (
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5>{reportTitle}</h5>
          <div className="btn-group">
            <button 
              className="btn btn-gov-success btn-sm"
              onClick={() => exportToCSV(reportData, `${reportTitle.replace(/\s+/g, '_')}_${Date.now()}.csv`)}
            >
              📄 Export CSV
            </button>
            <button 
              className="btn btn-gov-primary btn-sm"
              onClick={() => generateReport(selectedReport)}
            >
              📊 Generate Report
            </button>
          </div>
        </div>
        
        <div className="table-responsive">
          <table className="table gov-table">
            <thead>
              <tr>
                {columns.map(column => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.slice(0, 50).map((row, index) => (
                <tr key={index}>
                  {columns.map(column => (
                    <td key={column}>{row[column]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {reportData.length > 50 && (
          <div className="text-center mt-3">
            <small className="text-muted">
              Showing first 50 rows of {reportData.length} total records. 
              Export to CSV to view all data.
            </small>
          </div>
        )}
      </div>
    );
  };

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
                Central Dashboard
              </button>
            </li>
            <li className="breadcrumb-item active">Reports</li>
          </ol>
        </nav>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-8">
          <h2 className="text-primary fw-bold mb-1">📋 Central Reports</h2>
          <p className="text-muted">Generate comprehensive reports and export data for analysis</p>
        </div>
        <div className="col-md-4 text-end">
          <div className="d-flex gap-2 justify-content-end">
            <select 
              className="form-select form-select-sm"
              value={filters.dateRange}
              onChange={(e) => setFilters({...filters, dateRange: e.target.value})}
            >
              <option value="3months">Last 3 Months</option>
              <option value="6months">Last 6 Months</option>
              <option value="1year">Last Year</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>
      </div>

      <div className="row">
        {/* Report Selection & Filters */}
        <div className="col-md-3">
          <div className="gov-card mb-4">
            <div className="gov-card-header">
              <h6 className="gov-card-title mb-0">📊 Report Types</h6>
            </div>
            <div className="gov-card-body">
              <div className="list-group list-group-flush">
                <button
                  className={`list-group-item list-group-item-action ${selectedReport === 'fund-utilization' ? 'active' : ''}`}
                  onClick={() => setSelectedReport('fund-utilization')}
                >
                  💰 Fund Utilization
                </button>
                <button
                  className={`list-group-item list-group-item-action ${selectedReport === 'project-performance' ? 'active' : ''}`}
                  onClick={() => setSelectedReport('project-performance')}
                >
                  🏗️ Project Performance
                </button>
                <button
                  className={`list-group-item list-group-item-action ${selectedReport === 'financial-summary' ? 'active' : ''}`}
                  onClick={() => setSelectedReport('financial-summary')}
                >
                  📈 Financial Summary
                </button>
                <button
                  className={`list-group-item list-group-item-action ${selectedReport === 'agency-performance' ? 'active' : ''}`}
                  onClick={() => setSelectedReport('agency-performance')}
                >
                  🏢 Agency Performance
                </button>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="gov-card mb-4">
            <div className="gov-card-header">
              <h6 className="gov-card-title mb-0">🔍 Filters</h6>
            </div>
            <div className="gov-card-body">
              <div className="mb-3">
                <label className="form-label small">State</label>
                <select 
                  className="form-select form-select-sm"
                  value={filters.state}
                  onChange={(e) => setFilters({...filters, state: e.target.value})}
                >
                  <option value="all">All States</option>
                  {reportData.states.map(state => (
                    <option key={state.id} value={state.stateCode}>{state.stateName}</option>
                  ))}
                </select>
              </div>
              
              <div className="mb-3">
                <label className="form-label small">Component</label>
                <select 
                  className="form-select form-select-sm"
                  value={filters.component}
                  onChange={(e) => setFilters({...filters, component: e.target.value})}
                >
                  <option value="all">All Components</option>
                  <option value="Infrastructure Development">Infrastructure Development</option>
                  <option value="Medical Equipment">Medical Equipment</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="IT Infrastructure">IT Infrastructure</option>
                </select>
              </div>
              
              <div className="mb-3">
                <label className="form-label small">Status</label>
                <select 
                  className="form-select form-select-sm"
                  value={filters.status}
                  onChange={(e) => setFilters({...filters, status: e.target.value})}
                >
                  <option value="all">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Ongoing">Ongoing</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              
              <button 
                className="btn btn-gov-secondary btn-sm w-100"
                onClick={fetchReportData}
                disabled={loading}
              >
                {loading ? 'Updating...' : '🔄 Apply Filters'}
              </button>
            </div>
          </div>

          {/* Generated Reports */}
          <div className="gov-card">
            <div className="gov-card-header">
              <h6 className="gov-card-title mb-0">📁 Generated Reports</h6>
            </div>
            <div className="gov-card-body">
              {generatedReports.length === 0 ? (
                <p className="text-muted small">No reports generated yet</p>
              ) : (
                <div className="list-group list-group-flush">
                  {generatedReports.map(report => (
                    <div key={report.id} className="list-group-item px-0">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6 className="mb-1 small">{report.id}</h6>
                          <p className="mb-1 small text-muted">{report.type.replace('-', ' ')}</p>
                          <small className="text-muted">{report.timestamp}</small>
                        </div>
                        <span className="badge bg-success">Ready</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Report Content */}
        <div className="col-md-9">
          <div className="gov-card">
            <div className="gov-card-header">
              <h5 className="gov-card-title mb-0">📊 Report Data</h5>
            </div>
            <div className="gov-card-body">
              {loading ? (
                <div className="text-center py-4">
                  <div className="gov-spinner mb-3"></div>
                  <p className="text-muted">Loading report data...</p>
                </div>
              ) : (
                renderReportContent()
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Report Summary Cards */}
      <div className="row mt-4">
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-primary">{reportData.states.length}</div>
            <div className="gov-stat-label">📊 Total States</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-success">{reportData.projects.length}</div>
            <div className="gov-stat-label">🏗️ Total Projects</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-info">{reportData.fundAllocations.length}</div>
            <div className="gov-stat-label">💰 Fund Allocations</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-warning">{generatedReports.length}</div>
            <div className="gov-stat-label">📋 Generated Reports</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;