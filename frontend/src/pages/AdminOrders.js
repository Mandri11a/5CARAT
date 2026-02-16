import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AdminOrders.css';

function AdminOrders() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    preparing: 0,
    out_for_delivery: 0,
    completed: 0,
    revenue: 0
  });

  const statusOptions = [
    { value: 'all', label: 'All Orders' },
    { value: 'pending', label: 'Pending' },
    { value: 'preparing', label: 'Preparing' },
    { value: 'out_for_delivery', label: 'Out for Delivery' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' }
  ];

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [filterStatus, user]);

  const checkAdminAccess = () => {
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token'); // Check for token
    
    if (!userData || !token) {
      navigate('/login');
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'admin') {
      navigate('/');
      return;
    }
    
    setUser(parsedUser);
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token'); // Get token
      
      if (!token) {
        console.error('No token found');
        navigate('/login');
        return;
      }
      
      const res = await axios.get('/api/orders/all', {
        headers: {
          'Authorization': `Bearer ${token}` // Use Authorization header
        }
      });
      
      setOrders(res.data);
      calculateStats(res.data);
    } catch (err) {
      console.error('Error fetching orders:', err);
      
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        alert('Your session has expired. Please login again.');
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (orderId, newStatus) => {
    if (!window.confirm(`Change order status to "${newStatus}"?`)) return;
    
    try {
      const token = localStorage.getItem('token'); // Get token
      
      if (!token) {
        alert('Your session has expired. Please login again.');
        navigate('/login');
        return;
      }
      
      await axios.put(`/api/orders/${orderId}/status`, 
        { status: newStatus },
        {
          headers: {
            'Authorization': `Bearer ${token}` // Use Authorization header
          }
        }
      );
      
      fetchOrders(); // Refresh orders
    } catch (err) {
      console.error('Error updating status:', err);
      
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        alert('Your session has expired. Please login again.');
        navigate('/login');
      } else {
        alert('Failed to update order status');
      }
    }
  };

  const calculateStats = (ordersData) => {
    const stats = {
      total: ordersData.length,
      pending: ordersData.filter(o => o.status === 'pending').length,
      preparing: ordersData.filter(o => o.status === 'preparing').length,
      out_for_delivery: ordersData.filter(o => o.status === 'out_for_delivery').length,
      completed: ordersData.filter(o => o.status === 'completed').length,
      cancelled: ordersData.filter(o => o.status === 'cancelled').length,
      revenue: ordersData
        .filter(o => o.status === 'completed')
        .reduce((sum, order) => sum + (order.total || 0), 0)
    };
    
    setStats(stats);
  };

  const filteredOrders = filterStatus === 'all' 
    ? orders 
    : orders.filter(order => order.status === filterStatus);

  const formatPrice = (price) => {
    return `₱${parseFloat(price || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ed8936',
      preparing: '#4299e1',
      out_for_delivery: '#9f7aea',
      completed: '#48bb78',
      cancelled: '#f56565'
    };
    return colors[status] || '#a0aec0';
  };

  const getStatusLabel = (status) => {
    const labels = {
      pending: 'Pending',
      preparing: 'Preparing',
      out_for_delivery: 'Out for Delivery',
      completed: 'Completed',
      cancelled: 'Cancelled'
    };
    return labels[status] || status;
  };

  const getStatusOptions = (currentStatus) => {
    const statusFlow = {
      pending: ['preparing', 'cancelled'],
      preparing: ['out_for_delivery', 'cancelled'],
      out_for_delivery: ['completed'],
      completed: [],
      cancelled: []
    };
    
    return statusFlow[currentStatus] || [];
  };

  if (!user) return <div className="loading">Checking permissions...</div>;

  return (
    <div className="admin-orders-container">
      <nav className="admin-nav">
        <button onClick={() => navigate('/admin')} className="back-btn-ao">
          ← Back to Dashboard
        </button>
        <h1>Order Management</h1>
        <div className="admin-info">
          <span>Orders: <strong>{stats.total}</strong></span>
        </div>
      </nav>

      <div className="admin-orders-content">
        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Revenue</h3>
            <div className="stat-number">{formatPrice(stats.revenue)}</div>
          </div>
          <div className="stat-card">
            <h3>Pending</h3>
            <div className="stat-number">{stats.pending}</div>
          </div>
          <div className="stat-card">
            <h3>Preparing</h3>
            <div className="stat-number">{stats.preparing}</div>
          </div>
          <div className="stat-card">
            <h3>In Delivery</h3>
            <div className="stat-number">{stats.out_for_delivery}</div>
          </div>
          <div className="stat-card">
            <h3>Completed</h3>
            <div className="stat-number">{stats.completed}</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="filter-section">
          <div className="filter-tabs">
            {statusOptions.map(option => (
              <button
                key={option.value}
                onClick={() => setFilterStatus(option.value)}
                className={`filter-tab ${filterStatus === option.value ? 'active' : ''}`}
              >
                {option.label}
                <span className="count">
                  ({option.value === 'all' ? stats.total : 
                    option.value === 'pending' ? stats.pending :
                    option.value === 'preparing' ? stats.preparing :
                    option.value === 'out_for_delivery' ? stats.out_for_delivery :
                    option.value === 'completed' ? stats.completed :
                    stats.cancelled})
                </span>
              </button>
            ))}
          </div>
          
          <button onClick={fetchOrders} className="refresh-btn" disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh Orders'}
          </button>
        </div>

        {/* Orders Table */}
        <div className="orders-table-section">
          {loading ? (
            <div className="loading">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="no-orders">
              <p>No orders found</p>
            </div>
          ) : (
            <div className="orders-table-container">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map(order => (
                    <tr key={order._id}>
                      <td className="order-id">#{order._id.substring(18)}</td>
                      <td>
                        <div className="customer-cell">
                          <div className="customer-avatar">
                            {order.userName?.charAt(0) || 'C'}
                          </div>
                          <div className="customer-info">
                            <strong>{order.userName}</strong>
                            <small>{order.userEmail}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="items-cell">
                          {order.items.slice(0, 2).map((item, index) => (
                            <span key={index} className="item-tag">
                              {item.name} ({item.quantity})
                            </span>
                          ))}
                          {order.items.length > 2 && (
                            <span className="more-tag">+{order.items.length - 2} more</span>
                          )}
                        </div>
                      </td>
                      <td className="total-cell">{formatPrice(order.total)}</td>
                      <td className="date-cell">{formatDate(order.createdAt)}</td>
                      <td>
                        <span 
                          className="status-badge"
                          style={{ backgroundColor: getStatusColor(order.status) }}
                        >
                          {getStatusLabel(order.status)}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          {getStatusOptions(order.status).map(status => (
                            <button
                              key={status}
                              onClick={() => handleStatusUpdate(order._id, status)}
                              className={`status-action-btn ${status}`}
                            >
                              Mark as {getStatusLabel(status)}
                            </button>
                          ))}
                          <button
                            onClick={() => navigate(`/admin/orders/${order._id}`)}
                            className="view-details-btn"
                          >
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Status Update Panel */}
        <div className="quick-actions">
          <h3>Quick Status Updates</h3>
          <div className="quick-buttons">
            <button 
              onClick={async () => {
                const pendingOrders = orders.filter(o => o.status === 'pending');
                if (pendingOrders.length > 0 && window.confirm(`Mark all ${pendingOrders.length} pending orders as preparing?`)) {
                  for (const order of pendingOrders) {
                    await handleStatusUpdate(order._id, 'preparing');
                  }
                }
              }}
              className="quick-btn preparing"
              disabled={stats.pending === 0}
            >
              Mark All Pending → Preparing
            </button>
            <button 
              onClick={async () => {
                const preparingOrders = orders.filter(o => o.status === 'preparing');
                if (preparingOrders.length > 0 && window.confirm(`Mark all ${preparingOrders.length} preparing orders as out for delivery?`)) {
                  for (const order of preparingOrders) {
                    await handleStatusUpdate(order._id, 'out_for_delivery');
                  }
                }
              }}
              className="quick-btn delivery"
              disabled={stats.preparing === 0}
            >
              Mark All Preparing → Delivery
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminOrders;