import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadarController,
  RadialLinearScale,
} from 'chart.js';
import { Bar, Line, Doughnut, Radar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadarController,
  RadialLinearScale
);

const Analytics = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState({
    states: [],
    projects: [],
    fundAllocations: [],
    iaFundAllocations: [],
    utilizationCertificates: [],
    workOrders: []
  });
  const [selectedTimeframe, setSelectedTimeframe] = useState('6months');

  useEffect(() => {
    fetchAnalyticsData();
  }, [selectedTimeframe]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);

      // Fetch all required collections
      const [statesSnap, projectsSnap, fundAllocSnap, iaFundAllocSnap, ucsSnap, workOrdersSnap] = await Promise.all([
        getDocs(collection(db, 'states')),
        getDocs(collection(db, 'projects')),
        getDocs(collection(db, 'fundAllocations')),
        getDocs(collection(db, 'iaFundAllocations')),
        getDocs(collection(db, 'utilizationCertificates')),
        getDocs(collection(db, 'workOrders'))
      ]);

      setAnalyticsData({
        states: statesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        projects: projectsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        fundAllocations: fundAllocSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        iaFundAllocations: iaFundAllocSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        utilizationCertificates: ucsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        workOrders: workOrdersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      });

    } catch (error) {
      console.error('Error fetching analytics data:', error);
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

  // Calculate key metrics
  const getKeyMetrics = () => {
    const { states, fundAllocations, iaFundAllocations, utilizationCertificates } = analyticsData;
    
    const totalAllocated = fundAllocations.reduce((sum, allocation) => sum + (allocation.amount || 0), 0);
    const totalDistributed = iaFundAllocations.reduce((sum, allocation) => sum + (allocation.amount || 0), 0);
    const totalCertified = utilizationCertificates.reduce((sum, uc) => sum + (uc.amountCertified || 0), 0);
    const avgUtilization = states.length > 0 
      ? states.reduce((sum, state) => sum + (state.fundUtilization || 0), 0) / states.length 
      : 0;

    return {
      totalAllocated,
      totalDistributed,
      totalCertified,
      avgUtilization: Math.round(avgUtilization * 100) / 100,
      distributionEfficiency: totalAllocated > 0 ? (totalDistributed / totalAllocated * 100) : 0,
      certificationRate: totalDistributed > 0 ? (totalCertified / totalDistributed * 100) : 0
    };
  };

  // Fund Flow Analysis Chart
  const getFundFlowData = () => {
    const metrics = getKeyMetrics();
    return {
      labels: ['Central Allocation', 'IA Distribution', 'UC Certified', 'Remaining'],
      datasets: [{
        label: 'Fund Flow (₹ Crores)',
        data: [
          metrics.totalAllocated / 10000000,
          metrics.totalDistributed / 10000000,
          metrics.totalCertified / 10000000,
          (metrics.totalAllocated - metrics.totalCertified) / 10000000
        ],
        backgroundColor: [
          'rgba(0, 51, 102, 0.8)',
          'rgba(0, 166, 81, 0.8)',
          'rgba(255, 102, 0, 0.8)',
          'rgba(255, 193, 7, 0.8)'
        ],
        borderColor: [
          'rgba(0, 51, 102, 1)',
          'rgba(0, 166, 81, 1)',
          'rgba(255, 102, 0, 1)',
          'rgba(255, 193, 7, 1)'
        ],
        borderWidth: 2
      }]
    };
  };

  // State Performance Radar Chart
  const getStatePerformanceData = () => {
    const { states } = analyticsData;
    const topStates = states.slice(0, 5);

    return {
      labels: ['Budget Utilization', 'Project Completion', 'Fund Distribution', 'Agency Performance', 'Timeline Adherence'],
      datasets: topStates.map((state, index) => ({
        label: state.stateName,
        data: [
          state.fundUtilization || 0,
          ((state.completedProjects || 0) / (state.totalProjects || 1)) * 100,
          Math.random() * 100, // Mock data for fund distribution efficiency
          Math.random() * 100, // Mock data for agency performance
          Math.random() * 100  // Mock data for timeline adherence
        ],
        borderColor: `hsl(${index * 72}, 70%, 50%)`,
        backgroundColor: `hsla(${index * 72}, 70%, 50%, 0.2)`,
        borderWidth: 2
      }))
    };
  };

  // Monthly Trend Data
  const getMonthlyTrendData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    return {
      labels: months.slice(0, 6), // Last 6 months
      datasets: [
        {
          label: 'Fund Allocations (₹ Crores)',
          data: [120, 190, 300, 250, 200, 280], // Mock monthly data
          borderColor: 'rgba(0, 51, 102, 1)',
          backgroundColor: 'rgba(0, 51, 102, 0.1)',
          tension: 0.4,
          fill: true
        },
        {
          label: 'Project Completions',
          data: [8, 12, 18, 15, 22, 25], // Mock project completion data
          borderColor: 'rgba(0, 166, 81, 1)',
          backgroundColor: 'rgba(0, 166, 81, 0.1)',
          tension: 0.4,
          fill: true
        }
      ]
    };
  };

  // Component Status Distribution
  const getComponentDistributionData = () => {
    const { fundAllocations } = analyticsData;
    const componentStats = {};
    
    fundAllocations.forEach(allocation => {
      const component = allocation.component || 'Others';
      componentStats[component] = (componentStats[component] || 0) + (allocation.amount || 0);
    });

    return {
      labels: Object.keys(componentStats),
      datasets: [{
        data: Object.values(componentStats).map(amount => amount / 10000000),
        backgroundColor: [
          '#003366', '#00A651', '#FF6600', '#FFC107',
          '#DC3545', '#6F42C1', '#20C997', '#FD7E14'
        ],
        borderColor: '#ffffff',
        borderWidth: 2
      }]
    };
  };

  const keyMetrics = getKeyMetrics();

  if (loading) {
    return (
      <div className="gov-dashboard-content">
        <div className="d-flex justify-content-center">
          <div className="text-center">
            <div className="gov-spinner mb-3"></div>
            <p className="text-muted">Loading Analytics...</p>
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
                Central Dashboard
              </button>
            </li>
            <li className="breadcrumb-item active">Analytics</li>
          </ol>
        </nav>
      </div>

      {/* Header */}
      <div className="row mb-4">
        <div className="col-md-8">
          <h2 className="text-primary fw-bold mb-1">📊 Advanced Analytics</h2>
          <p className="text-muted">Comprehensive insights and performance analysis across PM-AJAY program</p>
        </div>
        <div className="col-md-4 text-end">
          <select 
            className="form-select"
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            style={{ maxWidth: '200px', marginLeft: 'auto' }}
          >
            <option value="3months">Last 3 Months</option>
            <option value="6months">Last 6 Months</option>
            <option value="1year">Last Year</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      {/* Key Performance Indicators */}
      <div className="row mb-4">
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-primary">{formatCurrency(keyMetrics.totalAllocated).replace('₹', '₹')}</div>
            <div className="gov-stat-label">💰 Total Allocated</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-success">{formatCurrency(keyMetrics.totalDistributed).replace('₹', '₹')}</div>
            <div className="gov-stat-label">🎯 Distributed to IAs</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-info">{formatCurrency(keyMetrics.totalCertified).replace('₹', '₹')}</div>
            <div className="gov-stat-label">✅ UC Certified</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-warning">{keyMetrics.avgUtilization.toFixed(1)}%</div>
            <div className="gov-stat-label">📈 Avg Utilization</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-secondary">{keyMetrics.distributionEfficiency.toFixed(1)}%</div>
            <div className="gov-stat-label">⚡ Distribution Rate</div>
          </div>
        </div>
        <div className="col-md-2 mb-3">
          <div className="gov-stat-card gov-card-animate">
            <div className="gov-stat-number text-dark">{keyMetrics.certificationRate.toFixed(1)}%</div>
            <div className="gov-stat-label">📋 Certification Rate</div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="row mb-4">
        <div className="col-md-6">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">💸 Fund Flow Analysis</h5>
            </div>
            <div className="gov-card-body">
              <Bar 
                data={getFundFlowData()} 
                options={{
                  responsive: true,
                  plugins: {
                    legend: { display: false },
                    title: {
                      display: true,
                      text: 'Central → IA → UC Flow (₹ Crores)'
                    }
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      title: {
                        display: true,
                        text: 'Amount (₹ Crores)'
                      }
                    }
                  }
                }}
                height={120}
              />
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">📈 Monthly Performance Trends</h5>
            </div>
            <div className="gov-card-body">
              <Line 
                data={getMonthlyTrendData()} 
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'top' }
                  },
                  scales: {
                    y: {
                      beginAtZero: true
                    }
                  }
                }}
                height={120}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="row mb-4">
        <div className="col-md-8">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">🎯 State Performance Comparison</h5>
            </div>
            <div className="gov-card-body">
              <Radar 
                data={getStatePerformanceData()} 
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'right' }
                  },
                  scales: {
                    r: {
                      beginAtZero: true,
                      max: 100
                    }
                  }
                }}
                height={100}
              />
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">🏗️ Component Distribution</h5>
            </div>
            <div className="gov-card-body">
              <Doughnut 
                data={getComponentDistributionData()} 
                options={{
                  responsive: true,
                  plugins: {
                    legend: { position: 'bottom' }
                  }
                }}
                height={150}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Analytics Tables */}
      <div className="row">
        <div className="col-md-6">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">📊 State Performance Matrix</h5>
            </div>
            <div className="gov-card-body">
              <div className="table-responsive">
                <table className="table gov-table">
                  <thead>
                    <tr>
                      <th>State</th>
                      <th>Budget Utilization</th>
                      <th>Projects</th>
                      <th>Efficiency Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analyticsData.states.slice(0, 8).map((state) => {
                      const efficiency = (state.fundUtilization * 0.4) + 
                                       ((state.completedProjects / state.totalProjects) * 100 * 0.6);
                      return (
                        <tr key={state.id}>
                          <td>
                            <strong>{state.stateName}</strong>
                            <br />
                            <small className="text-muted">{state.stateCode}</small>
                          </td>
                          <td>
                            <span className={`fw-bold ${
                              state.fundUtilization >= 80 ? 'text-success' : 
                              state.fundUtilization >= 60 ? 'text-warning' : 'text-danger'
                            }`}>
                              {state.fundUtilization}%
                            </span>
                          </td>
                          <td>
                            <span className="badge bg-primary">{state.completedProjects}</span>
                            <small className="text-muted">/{state.totalProjects}</small>
                          </td>
                          <td>
                            <span className={`badge ${
                              efficiency >= 80 ? 'badge-gov-success' : 
                              efficiency >= 60 ? 'bg-warning' : 'bg-danger'
                            }`}>
                              {efficiency.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="gov-card gov-card-animate">
            <div className="gov-card-header">
              <h5 className="gov-card-title">⚠️ Risk Assessment</h5>
            </div>
            <div className="gov-card-body">
              <div className="alert alert-warning">
                <h6 className="alert-heading">⚡ Performance Alerts</h6>
                <ul className="mb-0">
                  <li>3 states below 60% utilization threshold</li>
                  <li>12 UCs pending approval for >30 days</li>
                  <li>Fund distribution efficiency at 78.5%</li>
                </ul>
              </div>
              
              <div className="alert alert-success">
                <h6 className="alert-heading">✅ Positive Trends</h6>
                <ul className="mb-0">
                  <li>15% increase in project completions</li>
                  <li>Average utilization improved by 8%</li>
                  <li>IA-EA fund flow streamlined</li>
                </ul>
              </div>

              <div className="alert alert-info">
                <h6 className="alert-heading">📈 Recommendations</h6>
                <ul className="mb-0">
                  <li>Focus on underperforming states</li>
                  <li>Accelerate UC approval process</li>
                  <li>Enhance monitoring systems</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;