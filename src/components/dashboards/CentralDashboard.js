import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import FundAllocation from '../central/FundAllocation';
import Analytics from '../central/Analytics';
import Reports from '../central/Reports';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const CentralDashboard = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [states, setStates] = useState([]);
  const [projects, setProjects] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [activeView, setActiveView] = useState('dashboard');
  const [nationalStats, setNationalStats] = useState({
    totalStates: 0,
    totalProjects: 0,
    totalBudget: 0,
    avgFundUtilization: 0,
    totalIAs: 0,
    totalEAs: 0
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch states data
      const statesSnapshot = await getDocs(collection(db, 'states'));
      const statesData = statesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStates(statesData);

      // Fetch projects data
      const projectsSnapshot = await getDocs(collection(db, 'projects'));
      const projectsData = projectsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProjects(projectsData);

      // Fetch critical alerts
      const alertsQuery = query(
        collection(db, 'alerts'),
        where('toRole', '==', 'CENTRAL'),
        orderBy('timestamp', 'desc')
      );
      const alertsSnapshot = await getDocs(alertsQuery);
      const alertsData = alertsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAlerts(alertsData.slice(0, 5)); // Latest 5 alerts

      // Calculate national statistics
      const totalStates = statesData.length;
      const totalProjects = statesData.reduce((sum, state) => sum + (state.totalProjects || 0), 0);
      const totalBudget = statesData.reduce((sum, state) => sum + (state.totalBudget || 0), 0);
      const totalIAs = statesData.reduce((sum, state) => sum + (state.totalIAs || 0), 0);
      const totalEAs = statesData.reduce((sum, state) => sum + (state.totalEAs || 0), 0);
      const avgFundUtilization = totalStates > 0 
        ? statesData.reduce((sum, state) => sum + (state.fundUtilization || 0), 0) / totalStates 
        : 0;

      setNationalStats({
        totalStates,
        totalProjects,
        totalBudget,
        totalIAs,
        totalEAs,
        avgFundUtilization: Math.round(avgFundUtilization * 100) / 100
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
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

  const getUtilizationColor = (utilization) => {
    if (utilization >= 80) return 'text-success';
    if (utilization >= 60) return 'text-warning';
    return 'text-danger';
  };

  // Chart data preparation
  const stateComparisonData = {
    labels: states.map(state => state.stateCode),
    datasets: [
      {
        label: 'Budget (Crores)',
        data: states.map(state => state.totalBudget / 10000000),
        backgroundColor: 'rgba(0, 51, 102, 0.8)',
        borderColor: 'rgba(0, 51, 102, 1)',
        borderWidth: 1,
      },
      {
        label: 'Fund Utilization %',
        data: states.map(state => state.fundUtilization),
        backgroundColor: 'rgba(255, 102, 0, 0.8)',
        borderColor: 'rgba(255, 102, 0, 1)',
        borderWidth: 1,
        yAxisID: 'y1',
      }
    ],
  };

  const utilizationData = {
    labels: ['Utilized', 'Pending'],
    datasets: [
      {
        data: [nationalStats.avgFundUtilization, 100 - nationalStats.avgFundUtilization],
        backgroundColor: ['#00A651', '#FF6600'],
        borderColor: ['#00A651', '#FF6600'],
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'State-wise Budget vs Utilization',
      },
    },
    scales: {
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        title: {
          display: true,
          text: 'Budget (Crores)'
        }
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        title: {
          display: true,
          text: 'Utilization %'
        },
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  if (loading) {
    return (
      <div className="gov-dashboard-content">
        <div className="d-flex justify-content-center">
          <div className="text-center">
            <div className="gov-spinner mb-3"></div>
            <p className="text-muted">Loading Central Dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show Fund Allocation component if selected
  if (activeView === 'fund-allocation') {
    return <FundAllocation user={user} />;
  }

  // Show Analytics component if selected
  if (activeView === 'analytics') {
    return <Analytics user={user} />;
  }

  // Show Reports component if selected
  if (activeView === 'reports') {
    return <Reports user={user} />;
  }

  return (
    <div className="gov-dashboard-content">
      {/* Breadcrumb */}
      <div className="gov-breadcrumb">
        <nav aria-label="breadcrumb">
          <ol className="breadcrumb">
            <li className="breadcrumb-item active">Central Dashboard</li>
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
                    activeView === 'fund-allocation' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('fund-allocation')}
                >
                  💰 Fund Allocation
                </button>
                <button 
                  className={`btn ${
                    activeView === 'analytics' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('analytics')}
                >
                  📈 Analytics
                </button>
                <button 
                  className={`btn ${
                    activeView === 'reports' ? 'btn-gov-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => setActiveView('reports')}
                >
                  📋 Reports
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col">
          <h2 className="text-primary fw-bold mb-1">🏛️ Central Government Dashboard</h2>
          <p className="text-muted">National PM-AJAY Program Overview & Management</p>
        </div>
      </div>

      {/* National Overview Cards */}
      <div className="row mb-4">
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-primary">🏛️ {nationalStats.totalStates}</div>
            <div className="gov-stat-label">Active States</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-success">🏥 {nationalStats.totalProjects}</div>
            <div className="gov-stat-label">Total Projects</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-info">🏢 {nationalStats.totalIAs}</div>
            <div className="gov-stat-label">Implementing Agencies</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-warning">⚡ {nationalStats.totalEAs}</div>
            <div className="gov-stat-label">Executing Agencies</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-secondary">📈 {nationalStats.avgFundUtilization}%</div>
            <div className="gov-stat-label">Avg. Fund Utilization</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-dark" style={{ fontSize: '20px' }}>💰 {formatCurrency(nationalStats.totalBudget).replace('₹', '₹')}</div>
            <div className="gov-stat-label">Total Budget</div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="row mb-4">
        <div className="col-md-8">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">📈 State Budget & Utilization Analysis</h5>
            </div>
            <div className="gov-card-body">
              <Bar data={stateComparisonData} options={chartOptions} height={100} />
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">🥧 National Fund Utilization</h5>
            </div>
            <div className="gov-card-body text-center">
              <Doughnut 
                data={utilizationData} 
                options={{
                  responsive: true,
                  plugins: {
                    legend: {
                      position: 'bottom',
                    },
                  },
                }} 
                height={200}
              />
              <div className="mt-3">
                <h4 className="text-primary">{nationalStats.avgFundUtilization}%</h4>
                <small className="text-muted">Average Utilization Rate</small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row">
        {/* State Comparison Table */}
        <div className="col-md-8 mb-4">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">🎯 State-wise Performance Comparison</h5>
            </div>
            <div className="gov-card-body">
              <div className="table-responsive">
                <table className="table gov-table">
                  <thead>
                    <tr>
                      <th>State</th>
                      <th>Total Budget</th>
                      <th>Projects</th>
                      <th>Fund Utilization</th>
                      <th>Agencies</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {states.map((state) => (
                      <tr key={state.id}>
                        <td>
                          <strong>{state.stateName}</strong>
                          <br />
                          <small className="text-muted">{state.totalDistricts} districts</small>
                        </td>
                        <td>{formatCurrency(state.totalBudget)}</td>
                        <td>
                          <span className="badge bg-primary me-1">{state.totalProjects}</span>
                          <br />
                          <small>
                            <span className="text-success">{state.completedProjects} completed</span> | 
                            <span className="text-warning ms-1">{state.ongoingProjects} ongoing</span>
                          </small>
                        </td>
                        <td>
                          <span className={`fw-bold ${getUtilizationColor(state.fundUtilization)}`}>
                            {state.fundUtilization}%
                          </span>
                        </td>
                        <td>
                          IAs: <span className="badge bg-info">{state.totalIAs}</span>
                          <br />
                          EAs: <span className="badge bg-warning">{state.totalEAs}</span>
                        </td>
                        <td>
                          <span className={`badge ${state.fundUtilization >= 70 ? 'bg-success' : 'bg-warning'}`}>
                            {state.fundUtilization >= 70 ? 'On Track' : 'Needs Attention'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Critical Alerts */}
        <div className="col-md-4 mb-4">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">🔔 Critical Alerts</h5>
            </div>
            <div className="gov-card-body">
              {alerts.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-muted">✓ No alerts at this time</p>
                  <small className="text-success">System operating normally</small>
                </div>
              ) : (
                alerts.map((alert) => (
                  <div key={alert.id} className={`gov-alert gov-alert-${alert.priority === 'High' ? 'danger' : 'warning'} mb-3`}>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <span className="badge badge-gov-secondary small">
                        {alert.fromRole} → {alert.toRole}
                      </span>
                      <small className="text-muted">
                        {alert.timestamp?.toDate().toLocaleDateString('en-IN')}
                      </small>
                    </div>
                    <p className="mb-2 fw-bold">{alert.message}</p>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className={`badge ${
                        alert.priority === 'High' ? 'bg-danger' : 
                        alert.priority === 'Medium' ? 'bg-warning' : 'bg-info'
                      }`}>
                        {alert.priority} Priority
                      </span>
                      <small className="text-muted">{alert.status}</small>
                    </div>
                  </div>
                ))
              )}
              <div className="text-center mt-3">
                <button className="btn btn-gov-secondary btn-sm" onClick={() => alert('View all alerts feature coming soon!')}>
                  🔍 View All Alerts
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fund Flow Summary */}
      <div className="row">
        <div className="col-12">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">💵 National Fund Flow Summary</h5>
            </div>
            <div className="gov-card-body">
              <div className="row text-center">
                <div className="col-md-3">
                  <div className="gov-stat-card">
                    <div className="gov-stat-number text-primary">{formatCurrency(nationalStats.totalBudget)}</div>
                    <div className="gov-stat-label">🏦 Total Allocated</div>
                    <div className="mt-2">
                      <div className="gov-progress">
                        <div className="gov-progress-bar" style={{ width: '100%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="gov-stat-card">
                    <div className="gov-stat-number text-success">{formatCurrency(nationalStats.totalBudget * nationalStats.avgFundUtilization / 100)}</div>
                    <div className="gov-stat-label">✅ Utilized</div>
                    <div className="mt-2">
                      <div className="gov-progress">
                        <div className="gov-progress-bar" style={{ width: `${nationalStats.avgFundUtilization}%` }}></div>
                      </div>
                      <small className="text-muted">{nationalStats.avgFundUtilization}% of total</small>
                    </div>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="gov-stat-card">
                    <div className="gov-stat-number text-warning">{formatCurrency(nationalStats.totalBudget * (100 - nationalStats.avgFundUtilization) / 100)}</div>
                    <div className="gov-stat-label">⏳ Pending</div>
                    <div className="mt-2">
                      <div className="gov-progress">
                        <div className="gov-progress-bar" style={{ width: `${100 - nationalStats.avgFundUtilization}%`, background: '#ffc107' }}></div>
                      </div>
                      <small className="text-muted">{100 - nationalStats.avgFundUtilization}% remaining</small>
                    </div>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="gov-stat-card">
                    <div className="gov-stat-number text-info">{nationalStats.avgFundUtilization}%</div>
                    <div className="gov-stat-label">📈 Efficiency Rating</div>
                    <div className="mt-2">
                      <span className={`badge ${
                        nationalStats.avgFundUtilization >= 80 ? 'badge-gov-success' : 
                        nationalStats.avgFundUtilization >= 60 ? 'bg-warning' : 'bg-danger'
                      }`}>
                        {nationalStats.avgFundUtilization >= 80 ? 'Excellent' : 
                         nationalStats.avgFundUtilization >= 60 ? 'Good' : 'Needs Improvement'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-center mt-4">
                <button 
                  className="btn btn-gov-primary me-2"
                  onClick={() => setActiveView('fund-allocation')}
                >
                  💰 Allocate More Funds
                </button>
                <button className="btn btn-outline-secondary" onClick={() => alert('Detailed reports coming soon!')}>
                  📈 View Detailed Reports
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CentralDashboard;