import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../config/firebase';

const IAReports = ({ user }) => {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState({
    iaData: null,
    executingAgencies: [],
    projects: [],
    workOrders: [],
    utilizationCertificates: [],
    iaFundAllocations: [],
    evidenceSubmissions: []
  });
  const [selectedReport, setSelectedReport] = useState('fund-utilization');
  const [filters, setFilters] = useState({
    dateRange: '6months',
    ea: 'all',
    project: 'all',
    status: 'all'
  });
  const [generatedReports, setGeneratedReports] = useState([]);

  useEffect(() => {
    if (user?.iaCode) {
      fetchReportData();
    }
  }, [user, filters]);

  const fetchReportData = async () => {
    if (!user?.iaCode) return;

    try {
      setLoading(true);

      // Fetch IA data
      const iaSnapshot = await getDocs(
        query(collection(db, 'implementingAgencies'), where('iaCode', '==', user.iaCode))
      );
      const iaData = !iaSnapshot.empty ? { id: iaSnapshot.docs[0].id, ...iaSnapshot.docs[0].data() } : null;

      // Fetch all related data
      const [eaSnap, projectsSnap, workOrdersSnap, ucsSnap, iaFundAllocSnap, evidenceSnap] = await Promise.all([
        getDocs(query(collection(db, 'executingAgencies'), where('iaCode', '==', user.iaCode))),
        getDocs(query(collection(db, 'projects'), where('iaCode', '==', user.iaCode))),
        getDocs(query(collection(db, 'workOrders'), where('iaCode', '==', user.iaCode))),
        getDocs(query(collection(db, 'utilizationCertificates'), where('iaCode', '==', user.iaCode))),
        getDocs(query(collection(db, 'iaFundAllocations'), where('iaCode', '==', user.iaCode))),
        getDocs(query(collection(db, 'evidenceSubmissions'), where('eaCode', 'in', 
          !iaSnapshot.empty ? iaSnapshot.docs[0].data().eaCodes || [] : [])))
      ]);

      setReportData({
        iaData,
        executingAgencies: eaSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        projects: projectsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        workOrders: workOrdersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        utilizationCertificates: ucsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        iaFundAllocations: iaFundAllocSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        evidenceSubmissions: evidenceSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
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
    const reportId = `IA-RPT-${Date.now()}`;
    const timestamp = new Date().toLocaleDateString('en-IN');
    
    const newReport = {
      id: reportId,
      type: reportType,
      timestamp: timestamp,
      filters: { ...filters },
      status: 'Generated'
    };

    setGeneratedReports(prev => [newReport, ...prev.slice(0, 9)]);
    alert(`Report ${reportId} generated successfully!`);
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
    const { iaData, iaFundAllocations, utilizationCertificates } = reportData;
    const totalDistributed = iaFundAllocations.reduce((sum, alloc) => sum + (alloc.amount || 0), 0);
    const totalCertified = utilizationCertificates.reduce((sum, uc) => sum + (uc.amountCertified || 0), 0);

    return [{
      'IA Name': iaData?.iaName || '',
      'IA Code': iaData?.iaCode || '',
      'Total Funds Received': formatCurrency(iaData?.totalFunds || 0),
      'Funds Distributed to EAs': formatCurrency(totalDistributed),
      'UC Certified Amount': formatCurrency(totalCertified),
      'Distribution Rate': iaData?.totalFunds ? `${((totalDistributed / iaData.totalFunds) * 100).toFixed(1)}%` : '0%',
      'Certification Rate': totalDistributed ? `${((totalCertified / totalDistributed) * 100).toFixed(1)}%` : '0%',
      'Pending Certification': formatCurrency(totalDistributed - totalCertified),
      'Total EAs': iaData?.totalEAs || 0,
      'Project Completion': `${iaData?.projectCompletion || 0}%`
    }];
  };

  const getEAPerformanceReport = () => {
    const { executingAgencies, iaFundAllocations, workOrders } = reportData;
    return executingAgencies.map(ea => {
      const eaAllocations = iaFundAllocations.filter(alloc => alloc.eaCode === ea.eaCode);
      const eaWorkOrders = workOrders.filter(wo => wo.eaCode === ea.eaCode);
      const totalAllocated = eaAllocations.reduce((sum, alloc) => sum + (alloc.amount || 0), 0);
      const totalContractValue = eaWorkOrders.reduce((sum, wo) => sum + (wo.contractValue || 0), 0);

      return {
        'EA Name': ea.eaName,
        'EA Code': ea.eaCode,
        'Location': ea.location?.address || '',
        'Workforce': ea.workforce || 0,
        'Compliance Score': `${ea.complianceScore || 0}%`,
        'Allocated Budget': formatCurrency(totalAllocated),
        'Contract Values': formatCurrency(totalContractValue),
        'Active Projects': ea.currentProjects?.length || 0,
        'Work Orders': eaWorkOrders.length,
        'Specialization': ea.specialization?.join(', ') || '',
        'Status': ea.isActive ? 'Active' : 'Inactive',
        'Performance Rating': ea.complianceScore >= 90 ? 'Excellent' : 
                             ea.complianceScore >= 80 ? 'Good' : 
                             ea.complianceScore >= 70 ? 'Satisfactory' : 'Needs Improvement'
      };
    });
  };

  const getProjectReport = () => {
    const { projects, workOrders } = reportData;
    return projects.map(project => {
      const projectWorkOrders = workOrders.filter(wo => wo.projectId === project.projectId);
      const totalContractValue = projectWorkOrders.reduce((sum, wo) => sum + (wo.contractValue || 0), 0);

      return {
        'Project ID': project.projectId,
        'Project Name': project.projectName,
        'Description': project.description || '',
        'Total Budget': formatCurrency(project.totalBudget || 0),
        'Contract Value': formatCurrency(totalContractValue),
        'Status': project.status,
        'Beneficiaries': project.beneficiaries || 0,
        'Approved Date': project.approvedDate?.toDate().toLocaleDateString('en-IN') || '',
        'Expected Completion': project.expectedCompletion?.toDate().toLocaleDateString('en-IN') || '',
        'Sub Projects': project.subProjects?.join(', ') || '',
        'Work Orders': projectWorkOrders.length,
        'Active EAs': [...new Set(projectWorkOrders.map(wo => wo.eaCode))].length
      };
    });
  };

  const getUCTrackingReport = () => {
    const { utilizationCertificates } = reportData;
    return utilizationCertificates.map(uc => ({
      'UC ID': uc.ucId,
      'Projects Covered': uc.projectsCovered?.join(', ') || '',
      'Amount Certified': formatCurrency(uc.amountCertified || 0),
      'Status': uc.status,
      'Submission Date': uc.submissionDate?.toDate().toLocaleDateString('en-IN') || '',
      'Approval Date': uc.approvalDate?.toDate().toLocaleDateString('en-IN') || 'Pending',
      'Days Pending': uc.daysPending || 0,
      'State Code': uc.stateCode,
      'Performance': uc.daysPending > 30 ? 'Delayed' : 
                    uc.daysPending > 15 ? 'Warning' : 
                    uc.status === 'Approved' ? 'On Time' : 'In Progress'
    }));
  };

  const renderReportContent = () => {
    let reportData, reportTitle;

    switch (selectedReport) {
      case 'fund-utilization':
        reportData = getFundUtilizationReport();
        reportTitle = 'Fund Utilization Report';
        break;
      case 'ea-performance':
        reportData = getEAPerformanceReport();
        reportTitle = 'EA Performance Report';
        break;
      case 'project-report':
        reportData = getProjectReport();
        reportTitle = 'Project Status Report';
        break;
      case 'uc-tracking':
        reportData = getUCTrackingReport();
        reportTitle = 'UC Tracking Report';
        break;
      default:
        reportData = [];
        reportTitle = 'Select a Report';
    }

    if (!reportData || reportData.length === 0) {
      return (
        <div className="text-center py-5">
          <p className="text-muted">No data available for the selected report.</p>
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
              Showing first 50 rows. Export to CSV to view all data.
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
                IA Dashboard
              </button>
            </li>
            <li className="breadcrumb-item active">Reports</li>
          </ol>
        </nav>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-8">
          <h2 className="text-primary fw-bold mb-1">📋 IA Reports</h2>
          <p className="text-muted">Generate detailed reports for {reportData.iaData?.iaName} operations</p>
        </div>
        <div className="col-md-4 text-end">
          <select 
            className="form-select form-select-sm"
            value={filters.dateRange}
            onChange={(e) => setFilters({...filters, dateRange: e.target.value})}
            style={{ maxWidth: '200px', marginLeft: 'auto' }}
          >
            <option value="3months">Last 3 Months</option>
            <option value="6months">Last 6 Months</option>
            <option value="1year">Last Year</option>
            <option value="all">All Time</option>
          </select>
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
                  className={`list-group-item list-group-item-action ${selectedReport === 'ea-performance' ? 'active' : ''}`}
                  onClick={() => setSelectedReport('ea-performance')}
                >
                  ⚡ EA Performance
                </button>
                <button
                  className={`list-group-item list-group-item-action ${selectedReport === 'project-report' ? 'active' : ''}`}
                  onClick={() => setSelectedReport('project-report')}
                >
                  🏗️ Project Reports
                </button>
                <button
                  className={`list-group-item list-group-item-action ${selectedReport === 'uc-tracking' ? 'active' : ''}`}
                  onClick={() => setSelectedReport('uc-tracking')}
                >
                  📋 UC Tracking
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
                <label className="form-label small">Executing Agency</label>
                <select 
                  className="form-select form-select-sm"
                  value={filters.ea}
                  onChange={(e) => setFilters({...filters, ea: e.target.value})}
                >
                  <option value="all">All EAs</option>
                  {reportData.executingAgencies.map(ea => (
                    <option key={ea.id} value={ea.eaCode}>{ea.eaName}</option>
                  ))}
                </select>
              </div>
              
              <div className="mb-3">
                <label className="form-label small">Project</label>
                <select 
                  className="form-select form-select-sm"
                  value={filters.project}
                  onChange={(e) => setFilters({...filters, project: e.target.value})}
                >
                  <option value="all">All Projects</option>
                  {reportData.projects.map(project => (
                    <option key={project.id} value={project.projectId}>{project.projectName}</option>
                  ))}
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
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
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

      {/* Summary Cards */}
      <div className="row mt-4">
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-primary">{reportData.executingAgencies.length}</div>
            <div className="gov-stat-label">⚡ Total EAs</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-success">{reportData.projects.length}</div>
            <div className="gov-stat-label">🏗️ Active Projects</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-info">{reportData.utilizationCertificates.length}</div>
            <div className="gov-stat-label">📋 UCs Submitted</div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-warning">{generatedReports.length}</div>
            <div className="gov-stat-label">📁 Generated Reports</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IAReports;