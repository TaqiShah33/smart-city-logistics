
import { useEffect, useState } from 'react';
import DeliveryHistory from './components/DeliveryHistory';

import {
  getDeliveries,
  getCustomers,
  getAgents,
  createDelivery,
  getDeliveryReports,
  getAgentPerformance
} from './api';

import DeliveryMap from './components/DeliveryMap';
import NearbyDeliveries from './components/NearbyDeliveries';

import './App.css';

const DELIVERY_STATUSES = [
  'pending',
  'assigned',
  'picked_up',
  'in_transit',
  'delivered',
  'cancelled'
];

function App() {
  const [activePage, setActivePage] = useState('dashboard');

  const [deliveries, setDeliveries] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [agents, setAgents] = useState([]);

  // MongoDB aggregation report state
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState('');

  // Agent performance state
  const [agentPerformance, setAgentPerformance] = useState([]);
  const [agentPerformanceLoading, setAgentPerformanceLoading] = useState(true);
  const [agentPerformanceError, setAgentPerformanceError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedDelivery, setSelectedDelivery] = useState('');
  const [selectedAgent, setSelectedAgent] = useState('');
  const [assignmentMessage, setAssignmentMessage] = useState('');

  const [statusDelivery, setStatusDelivery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [formMessage, setFormMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emptyForm = {
    customer: '',
    pickupAddress: '',
    pickupLongitude: '',
    pickupLatitude: '',
    deliveryAddress: '',
    deliveryLongitude: '',
    deliveryLatitude: '',
    deliveryFee: ''
  };

  const [formData, setFormData] = useState(emptyForm);

  const recordsPerPage = 10;

  // Fetch MongoDB aggregation reports
  async function refreshReports() {
    setReportLoading(true);
    setReportError('');

    try {
      const result = await getDeliveryReports();
      setReportData(result);
    } catch (error) {
      console.error('Reports API Error:', error);
      setReportError(error.message);
    } finally {
      setReportLoading(false);
    }
  }

  // Fetch delivery agent performance
  async function refreshAgentPerformance() {
    setAgentPerformanceLoading(true);
    setAgentPerformanceError('');

    try {
      const result = await getAgentPerformance();
      setAgentPerformance(result);
    } catch (error) {
      console.error('Agent Performance API Error:', error);
      setAgentPerformanceError(error.message);
    } finally {
      setAgentPerformanceLoading(false);
    }
  }

  // Load initial application data
  useEffect(() => {
    async function loadData() {
      const [
        deliveryData,
        customerData,
        agentData,
        performanceData
      ] = await Promise.all([
        getDeliveries(),
        getCustomers(),
        getAgents(),
        getAgentPerformance()
      ]);

      setDeliveries(deliveryData);
      setCustomers(customerData);
      setAgents(agentData);
      setAgentPerformance(performanceData);

      await refreshReports();
      setAgentPerformanceLoading(false);
    }

    loadData().catch(error => {
      console.error('Application loading error:', error);
      setAgentPerformanceError(error.message);
      setAgentPerformanceLoading(false);
    });
  }, []);

  // Dashboard statistics
  const totalDeliveries = deliveries.length;

  const pendingDeliveries = deliveries.filter(
    delivery => delivery.status === 'pending'
  ).length;

  const completedDeliveries = deliveries.filter(
    delivery => delivery.status === 'delivered'
  ).length;

  const activeAgents = new Set(
    deliveries
      .filter(delivery => delivery.deliveryAgent?._id)
      .map(delivery => delivery.deliveryAgent._id)
  ).size;

  const totalRevenue = deliveries
    .filter(delivery => delivery.status === 'delivered')
    .reduce(
      (total, delivery) => total + Number(delivery.deliveryFee || 0),
      0
    );

  const statusChartData = DELIVERY_STATUSES.map(status => ({
    status,
    count: deliveries.filter(
      delivery => delivery.status === status
    ).length
  }));

  const maxStatusCount = Math.max(
    ...statusChartData.map(item => item.count),
    1
  );

  const feeChartData = DELIVERY_STATUSES.map(status => ({
    status,
    total: deliveries
      .filter(delivery => delivery.status === status)
      .reduce(
        (sum, delivery) => sum + Number(delivery.deliveryFee || 0),
        0
      )
  }));

  const maxFeeTotal = Math.max(
    ...feeChartData.map(item => item.total),
    1
  );

  // Delivery filtering and pagination
  const filteredDeliveries = deliveries.filter(delivery => {
    const customerName = delivery.customer?.name || '';
    const status = delivery.status || '';

    const matchesSearch =
      customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      status.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(
    filteredDeliveries.length / recordsPerPage
  );

  const startIndex = (currentPage - 1) * recordsPerPage;

  const currentDeliveries = filteredDeliveries.slice(
    startIndex,
    startIndex + recordsPerPage
  );

  function updateForm(field, value) {
    setFormData(previous => ({
      ...previous,
      [field]: value
    }));
  }

  // Create delivery
  async function handleCreateDelivery(e) {
    e.preventDefault();
    setIsSubmitting(true);
    setFormMessage('');

    try {
      const newDelivery = await createDelivery({
        customer: formData.customer,

        pickupLocation: {
          address: formData.pickupAddress,
          coordinates: {
            type: 'Point',
            coordinates: [
              Number(formData.pickupLongitude),
              Number(formData.pickupLatitude)
            ]
          }
        },

        deliveryLocation: {
          address: formData.deliveryAddress,
          coordinates: {
            type: 'Point',
            coordinates: [
              Number(formData.deliveryLongitude),
              Number(formData.deliveryLatitude)
            ]
          }
        },

        deliveryFee: Number(formData.deliveryFee)
      });

      setDeliveries(previous => [newDelivery, ...previous]);
      setCurrentPage(1);
      setSearchTerm('');
      setStatusFilter('all');
      setFormData(emptyForm);
      setShowDeliveryForm(false);
      setFormMessage('Delivery created successfully!');

      await refreshReports();
      await refreshAgentPerformance();

    } catch (error) {
      setFormMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Assign delivery agent
  async function handleAssignAgent() {
    if (!selectedDelivery || !selectedAgent) {
      setAssignmentMessage(
        'Please select a delivery and an agent.'
      );
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/deliveries/${selectedDelivery}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            deliveryAgent: selectedAgent,
            status: 'assigned'
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Assignment failed');
      }

      const updatedDeliveries = await getDeliveries();

      setDeliveries(updatedDeliveries);
      setSelectedDelivery('');
      setSelectedAgent('');
      setAssignmentMessage(
        'Delivery agent assigned successfully!'
      );

      await refreshReports();
      await refreshAgentPerformance();

    } catch (error) {
      setAssignmentMessage(error.message);
    }
  }

  // Update delivery status
  async function handleUpdateStatus() {
    if (!statusDelivery || !selectedStatus) {
      setStatusMessage(
        'Please select a delivery and a status.'
      );
      return;
    }

    setIsUpdatingStatus(true);
    setStatusMessage('');

    try {
      const response = await fetch(
        `http://localhost:5000/api/deliveries/${statusDelivery}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            status: selectedStatus
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || 'Status update failed'
        );
      }

      const updatedDeliveries = await getDeliveries();

      setDeliveries(updatedDeliveries);
      setStatusDelivery('');
      setSelectedStatus('');
      setStatusMessage(
        'Delivery status updated successfully!'
      );

      await refreshReports();
      await refreshAgentPerformance();

    } catch (error) {
      setStatusMessage(error.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  // Reusable delivery table
  function renderDeliveryTable(records, showSerial = true) {
    return (
      <div className="table-container">
        <table>
          <thead>
            <tr>
              {showSerial && <th>Serial No.</th>}
              <th>Customer</th>
              <th>Status</th>
              <th>Pickup Location</th>
              <th>Delivery Fee</th>
              <th>Delivery Agent</th>
<th>Status History</th>
            </tr>
          </thead>

          <tbody>
            {records.map((delivery, index) => (
              <tr key={delivery._id}>
                {showSerial && <td>{index + 1}</td>}

                <td>
                  {delivery.customer?.name || 'Unknown'}
                </td>

                <td>
                  <span className={`status-badge ${delivery.status}`}>
                    {delivery.status?.replace('_', ' ')}
                  </span>
                </td>

                <td>
                  {delivery.pickupLocation?.address || 'N/A'}
                </td>

                <td>Rs. {delivery.deliveryFee}</td>

                <td>
                  {delivery.deliveryAgent?.name || 'Not Assigned'}
                </td>
                <td>
  <DeliveryHistory deliveryId={delivery._id} />
</td>
              </tr>
            ))}

            {records.length === 0 && (
              <tr>
                <td colSpan={showSerial ? 6 : 5}>
                  No deliveries found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  }

  // Dashboard
  function renderDashboard() {
    return (
      <>
        <section className="welcome">
          <h2>Welcome to SmartLogistics</h2>
          <p>Monitor and manage your delivery operations.</p>
        </section>

        <section className="stats">
          <div className="stat-card">
            <h3>Total Deliveries</h3>
            <p>{totalDeliveries.toLocaleString()}</p>
          </div>

          <div className="stat-card">
            <h3>Pending Deliveries</h3>
            <p>{pendingDeliveries.toLocaleString()}</p>
          </div>

          <div className="stat-card">
            <h3>Completed Deliveries</h3>
            <p>{completedDeliveries.toLocaleString()}</p>
          </div>

          <div className="stat-card">
            <h3>Active Agents</h3>
            <p>{activeAgents.toLocaleString()}</p>
          </div>
        </section>

        <section className="dashboard-charts">
          <div className="chart-card">
            <h2>Delivery Status Chart</h2>
            <p className="chart-description">
              Number of deliveries in each status
            </p>

            {statusChartData.map(item => (
              <div className="chart-row" key={item.status}>
                <span className="chart-label">
                  {item.status.replace('_', ' ')}
                </span>

                <div className="chart-bar-background">
                  <div
                    className={`chart-bar status-chart-bar ${item.status}`}
                    style={{
                      width: `${(item.count / maxStatusCount) * 100}%`
                    }}
                  />
                </div>

                <strong className="chart-value">
                  {item.count.toLocaleString()}
                </strong>
              </div>
            ))}
          </div>

          <div className="chart-card">
            <h2>Delivery Fees Chart</h2>
            <p className="chart-description">
              Total delivery fees grouped by status
            </p>

            {feeChartData.map(item => (
              <div className="chart-row" key={item.status}>
                <span className="chart-label">
                  {item.status.replace('_', ' ')}
                </span>

                <div className="chart-bar-background">
                  <div
                    className={`chart-bar fee-chart-bar ${item.status}`}
                    style={{
                      width: `${(item.total / maxFeeTotal) * 100}%`
                    }}
                  />
                </div>

                <strong className="chart-value">
                  {item.total.toLocaleString()}
                </strong>
              </div>
            ))}

            <div className="chart-total">
              Delivered Revenue: Rs. {totalRevenue.toLocaleString()}
            </div>
          </div>
        </section>

        {/* Delivery Agent Performance */}
        <section className="recent">
          <div className="delivery-heading">
            <div>
              <h2>Delivery Agent Performance</h2>
              <p className="chart-description">
                Performance statistics calculated using MongoDB aggregation.
              </p>
            </div>

            <button
              className="create-delivery-btn"
              onClick={refreshAgentPerformance}
              disabled={agentPerformanceLoading}
            >
              {agentPerformanceLoading ? 'Loading...' : 'Refresh Performance'}
            </button>
          </div>

          {agentPerformanceLoading && (
            <p>Loading agent performance...</p>
          )}

          {agentPerformanceError && (
            <div>
              <p className="form-message">
                {agentPerformanceError}
              </p>

              <button onClick={refreshAgentPerformance}>
                Retry
              </button>
            </div>
          )}

          {!agentPerformanceLoading && !agentPerformanceError && (
            <>
              <p>
                Registered agents with assigned deliveries: {' '}
                {agentPerformance.length}
              </p>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Agent Name</th>
                      <th>Email</th>
                      <th>Total Deliveries</th>
                      <th>Completed</th>
                      <th>Active</th>
                    </tr>
                  </thead>

                  <tbody>
                    {agentPerformance.map((agent, index) => (
                      <tr key={agent.agentId}>
                        <td>{index + 1}</td>
                        <td>{agent.name}</td>
                        <td>{agent.email}</td>
                        <td>{agent.totalDeliveries}</td>
                        <td>{agent.completedDeliveries}</td>
                        <td>{agent.activeDeliveries}</td>
                      </tr>
                    ))}

                    {agentPerformance.length === 0 && (
                      <tr>
                        <td colSpan="6">
                          No agent performance data available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <section className="recent">
          <div className="delivery-heading">
            <h2>Recent Deliveries</h2>

            <button
              className="create-delivery-btn"
              onClick={() => setActivePage('deliveries')}
            >
              Manage Deliveries
            </button>
          </div>

          {renderDeliveryTable(deliveries.slice(0, 10))}
        </section>
      </>
    );
  }

  // Deliveries page
  function renderDeliveries() {
    return (
      <section className="recent">
        <div className="delivery-heading">
          <h2>Manage Deliveries</h2>

          <button
            className="create-delivery-btn"
            onClick={() => {
              setFormMessage('');
              setShowDeliveryForm(true);
            }}
          >
            + Create New Delivery
          </button>
        </div>

        {formMessage && (
          <p className="form-message" role="status">
            {formMessage}
          </p>
        )}

        {showDeliveryForm && (
          <div className="delivery-form-container">
            <h2>Create New Delivery</h2>

            <form onSubmit={handleCreateDelivery}>
              <label>Customer</label>

              <select
                value={formData.customer}
                onChange={e => updateForm('customer', e.target.value)}
                required
              >
                <option value="">Select Customer</option>

                {customers.map(customer => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name} - {customer.email}
                  </option>
                ))}
              </select>

              <h3>Pickup Location</h3>

              <label>Pickup Address</label>

              <input
                type="text"
                placeholder="e.g. F-6 Markaz, Islamabad"
                value={formData.pickupAddress}
                onChange={e => updateForm('pickupAddress', e.target.value)}
                required
              />

              <div className="coordinate-fields">
                <input
                  type="number"
                  step="any"
                  placeholder="Longitude"
                  value={formData.pickupLongitude}
                  onChange={e => updateForm('pickupLongitude', e.target.value)}
                  required
                />

                <input
                  type="number"
                  step="any"
                  placeholder="Latitude"
                  value={formData.pickupLatitude}
                  onChange={e => updateForm('pickupLatitude', e.target.value)}
                  required
                />
              </div>

              <h3>Delivery Location</h3>

              <label>Delivery Address</label>

              <input
                type="text"
                placeholder="e.g. Blue Area, Islamabad"
                value={formData.deliveryAddress}
                onChange={e => updateForm('deliveryAddress', e.target.value)}
                required
              />

              <div className="coordinate-fields">
                <input
                  type="number"
                  step="any"
                  placeholder="Longitude"
                  value={formData.deliveryLongitude}
                  onChange={e => updateForm('deliveryLongitude', e.target.value)}
                  required
                />

                <input
                  type="number"
                  step="any"
                  placeholder="Latitude"
                  value={formData.deliveryLatitude}
                  onChange={e => updateForm('deliveryLatitude', e.target.value)}
                  required
                />
              </div>

              <h3>Delivery Fee</h3>

              <input
                type="number"
                min="0"
                step="any"
                placeholder="Delivery Fee (Rs.)"
                value={formData.deliveryFee}
                onChange={e => updateForm('deliveryFee', e.target.value)}
                required
              />

              <div className="form-buttons">
                <button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : 'Save Delivery'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowDeliveryForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <input
          type="text"
          placeholder="Search by customer or status..."
          value={searchTerm}
          onChange={e => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          className="search-input"
        />

        <select
          className="search-input"
          value={statusFilter}
          onChange={e => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="all">All Statuses</option>

          {DELIVERY_STATUSES.map(status => (
            <option key={status} value={status}>
              {status.replace('_', ' ')}
            </option>
          ))}
        </select>

        <div className="assignment-container">
          <h2>Assign Delivery Agent</h2>

          <label>Select Delivery</label>

          <select
            value={selectedDelivery}
            onChange={e => setSelectedDelivery(e.target.value)}
          >
            <option value="">Choose a delivery</option>

            {deliveries.map(delivery => (
              <option key={delivery._id} value={delivery._id}>
                {delivery.customer?.name || 'Unknown'} - {delivery.status}
              </option>
            ))}
          </select>

          <label>Select Delivery Agent</label>

          <select
            value={selectedAgent}
            onChange={e => setSelectedAgent(e.target.value)}
          >
            <option value="">Choose an agent</option>

            {agents.map(agent => (
              <option key={agent._id} value={agent._id}>
                {agent.name} - {agent.email}
              </option>
            ))}
          </select>

          <button onClick={handleAssignAgent}>
            Assign Agent
          </button>

          {assignmentMessage && <p>{assignmentMessage}</p>}
        </div>

        <div className="assignment-container">
          <h2>Update Delivery Status</h2>

          <label>Select Delivery</label>

          <select
            value={statusDelivery}
            onChange={e => {
              setStatusDelivery(e.target.value);
              setStatusMessage('');
            }}
          >
            <option value="">Choose a delivery</option>

            {deliveries.map(delivery => (
              <option key={delivery._id} value={delivery._id}>
                {delivery.customer?.name || 'Unknown'} - {delivery.status}
              </option>
            ))}
          </select>

          <label>Select New Status</label>

          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
          >
            <option value="">Choose new status</option>

            {DELIVERY_STATUSES.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>

          <button
            onClick={handleUpdateStatus}
            disabled={isUpdatingStatus}
          >
            {isUpdatingStatus ? 'Updating...' : 'Update Status'}
          </button>

          {statusMessage && (
            <p role="status">{statusMessage}</p>
          )}
        </div>

        <h2>All Deliveries</h2>

        {renderDeliveryTable(currentDeliveries)}

        <div className="pagination">
          <button
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>

          <span>
            Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            Next
          </button>
        </div>
      </section>
    );
  }

  // Customers page
  function renderCustomers() {
    return (
      <section className="recent">
        <h2>Customers</h2>
        <p>Total customers: {customers.length}</p>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Serial No.</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Account Status</th>
              </tr>
            </thead>

            <tbody>
              {customers.map((customer, index) => (
                <tr key={customer._id}>
                  <td>{index + 1}</td>
                  <td>{customer.name}</td>
                  <td>{customer.email}</td>
                  <td>{customer.phone || 'N/A'}</td>
                  <td>{customer.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}

              {customers.length === 0 && (
                <tr>
                  <td colSpan="5">No customers found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // Agents page
  function renderAgents() {
    return (
      <section className="recent">
        <h2>Delivery Agents</h2>
        <p>Total registered agents: {agents.length}</p>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Serial No.</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Account Status</th>
              </tr>
            </thead>

            <tbody>
              {agents.map((agent, index) => (
                <tr key={agent._id}>
                  <td>{index + 1}</td>
                  <td>{agent.name}</td>
                  <td>{agent.email}</td>
                  <td>{agent.phone || 'N/A'}</td>
                  <td>{agent.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}

              {agents.length === 0 && (
                <tr>
                  <td colSpan="5">No delivery agents found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // Tracking page
  function renderTracking() {
    return (
      <section className="recent">
        <h2>Live Delivery Tracking</h2>
        <p>
          View the stored pickup and destination coordinates
          of deliveries on the Islamabad map.
        </p>

        <DeliveryMap deliveries={deliveries.slice(0, 100)} />
      </section>
    );
  }

  // Nearby search page
  function renderNearbySearch() {
    return (
      <section className="recent">
        <NearbyDeliveries />
      </section>
    );
  }

  // Reports page: uses MongoDB aggregation results
  function renderReports() {
    if (reportLoading) {
      return (
        <section className="recent">
          <h2>Delivery Performance Reports</h2>
          <p>Loading reports from MongoDB...</p>
        </section>
      );
    }

    if (reportError) {
      return (
        <section className="recent">
          <h2>Delivery Performance Reports</h2>
          <p className="form-message">{reportError}</p>

          <button onClick={refreshReports}>
            Retry Loading Reports
          </button>
        </section>
      );
    }

    if (!reportData) {
      return (
        <section className="recent">
          <h2>No report data available.</h2>
        </section>
      );
    }

    const overview = reportData.overview;
    const breakdown = reportData.statusBreakdown || [];

    const total = overview.totalDeliveries || 0;
    const delivered = overview.deliveredCount || 0;
    const revenue = overview.deliveredRevenue || 0;
    const allFees = overview.totalRevenue || 0;

    const completionRate = total > 0
      ? (delivered / total) * 100
      : 0;

    const averageDeliveryFee = delivered > 0
      ? revenue / delivered
      : 0;

    const pendingCount = breakdown.find(
      item => item._id === 'pending'
    )?.count || 0;

    return (
      <section className="reports-page">
        <div className="reports-heading">
          <h2>Delivery Performance Reports</h2>
          <p>
            Statistics calculated using MongoDB aggregation.
          </p>
        </div>

        <section className="stats report-stats">
          <div className="stat-card">
            <h3>Total Deliveries</h3>
            <p>{total.toLocaleString()}</p>
          </div>

          <div className="stat-card">
            <h3>Completed Deliveries</h3>
            <p>{delivered.toLocaleString()}</p>
          </div>

          <div className="stat-card">
            <h3>Completion Rate</h3>
            <p>{completionRate.toFixed(1)}%</p>
          </div>

          <div className="stat-card">
            <h3>Delivered Revenue</h3>
            <p>Rs. {revenue.toLocaleString()}</p>
          </div>
        </section>

        <section className="report-details">
          <div className="report-card">
            <h3>Average Delivery Fee</h3>
            <p className="report-number">
              Rs. {averageDeliveryFee.toLocaleString('en-PK', {
                maximumFractionDigits: 2
              })}
            </p>
            <span>Average per completed delivery</span>
          </div>

          <div className="report-card">
            <h3>Total Recorded Fees</h3>
            <p className="report-number">
              Rs. {allFees.toLocaleString()}
            </p>
            <span>Fees across all delivery statuses</span>
          </div>

          <div className="report-card">
            <h3>Pending Deliveries</h3>
            <p className="report-number">
              {pendingCount.toLocaleString()}
            </p>
            <span>Deliveries awaiting processing</span>
          </div>
        </section>

        <section className="report-panel">
          <h2>Delivery Completion Progress</h2>

          <div className="completion-info">
            <strong>{completionRate.toFixed(1)}% completed</strong>

            <span>
              {delivered.toLocaleString()} of {total.toLocaleString()} deliveries
            </span>
          </div>

          <div
            className="completion-track"
            role="progressbar"
            aria-valuenow={Number(completionRate.toFixed(1))}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Delivery completion percentage"
          >
            <div
              className="completion-fill"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </section>

        <section className="report-panel">
          <div className="delivery-heading">
            <h2>Detailed Status Breakdown</h2>

            <button
              className="create-delivery-btn"
              onClick={refreshReports}
            >
              Refresh Reports
            </button>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Delivery Status</th>
                  <th>Number of Deliveries</th>
                  <th>Percentage</th>
                  <th>Total Fees (Rs.)</th>
                  <th>Average Fee (Rs.)</th>
                </tr>
              </thead>

              <tbody>
                {breakdown.map(item => {
                  const percentage = total > 0
                    ? (item.count / total) * 100
                    : 0;

                  return (
                    <tr key={item._id}>
                      <td>
                        <span className={`status-badge ${item._id}`}>
                          {item._id.replace('_', ' ')}
                        </span>
                      </td>

                      <td>{item.count.toLocaleString()}</td>

                      <td>{percentage.toFixed(1)}%</td>

                      <td>{item.totalFees.toLocaleString()}</td>

                      <td>
                        {item.averageFee.toLocaleString('en-PK', {
                          maximumFractionDigits: 2
                        })}
                      </td>
                    </tr>
                  );
                })}

                <tr className="report-total-row">
                  <td><strong>Total</strong></td>
                  <td><strong>{total.toLocaleString()}</strong></td>
                  <td><strong>100%</strong></td>
                  <td><strong>{allFees.toLocaleString()}</strong></td>
                  <td>—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <p className="report-note">
          Revenue represents delivery fees from completed deliveries.
          Total recorded fees include all delivery statuses.
          These statistics are calculated on the MongoDB server
          using the aggregation pipeline.
        </p>
      </section>
    );
  }

  // Application pages
  const pages = {
    dashboard: {
      title: 'Dashboard',
      content: renderDashboard()
    },
    deliveries: {
      title: 'Deliveries',
      content: renderDeliveries()
    },
    customers: {
      title: 'Customers',
      content: renderCustomers()
    },
    agents: {
      title: 'Delivery Agents',
      content: renderAgents()
    },
    tracking: {
      title: 'Live Tracking',
      content: renderTracking()
    },
    nearby: {
      title: 'Nearby Search',
      content: renderNearbySearch()
    },
    reports: {
      title: 'Reports',
      content: renderReports()
    }
  };

  const currentPageContent = pages[activePage];

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
    { id: 'deliveries', label: 'Deliveries', icon: '📦' },
    { id: 'customers', label: 'Customers', icon: '👥' },
    { id: 'agents', label: 'Delivery Agents', icon: '🚚' },
    { id: 'tracking', label: 'Live Tracking', icon: '📍' },
    { id: 'nearby', label: 'Nearby Search', icon: '🔎' },
    { id: 'reports', label: 'Reports', icon: '📊' }
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>SmartLogistics</h2>

        <nav>
          {navigationItems.map(item => (
            <button
              key={item.id}
              type="button"
              className={`nav-button ${
                activePage === item.id ? 'active' : ''
              }`}
              onClick={() => setActivePage(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>{currentPageContent.title}</h1>
            <p>Smart City Logistics Management System</p>
          </div>

          <div className="admin">Administrator</div>
        </header>

        {currentPageContent.content}
      </main>
    </div>
  );
}

export default App;
