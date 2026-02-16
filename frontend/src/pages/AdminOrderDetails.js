import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import './AdminOrderDetails.css';

function AdminOrderDetails() {
  const navigate = useNavigate();
  const { id } = useParams(); // Get order ID from URL
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        navigate('/login');
        return;
      }

      const res = await axios.get(`/api/orders/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      setOrder(res.data);
    } catch (err) {
      console.error('Error fetching order:', err);
      setError('Failed to load order details');
      
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    if (!window.confirm(`Change order status to "${newStatus}"?`)) return;
    
    try {
      setUpdating(true);
      const token = localStorage.getItem('token');
      
      await axios.put(`/api/orders/${id}/status`, 
        { status: newStatus },
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      
      // Refresh order details
      fetchOrderDetails();
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update order status');
    } finally {
      setUpdating(false);
    }
  };

  const formatPrice = (price) => {
    return `₱${parseFloat(price || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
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

  const getAvailableStatusUpdates = (currentStatus) => {
    const statusFlow = {
      pending: ['preparing', 'cancelled'],
      preparing: ['out_for_delivery', 'cancelled'],
      out_for_delivery: ['completed'],
      completed: [],
      cancelled: []
    };
    return statusFlow[currentStatus] || [];
  };

  if (loading) return <div className="loading">Loading order details...</div>;
  if (error) return <div className="error-container">{error}</div>;
  if (!order) return <div className="error-container">Order not found</div>;

  return (
    <div className="admin-order-details-container">
      <nav className="details-nav">
        <button onClick={() => navigate('/admin/orders')} className="back-btn">
          ← Back to Orders
        </button>
        <h1>Order #{order._id.slice(-8)}</h1>
        <span 
          className="status-badge-large"
          style={{ backgroundColor: getStatusColor(order.status) }}
        >
          {getStatusLabel(order.status)}
        </span>
      </nav>

      <div className="details-content">
        {/* Order Information Grid */}
        <div className="details-grid">
          {/* Customer Information */}
<div className="detail-card">
  <h3>Customer Information</h3>
  <div className="detail-info">
    <p><strong>Name:</strong> {
      order.userName || 
      (order.user ? `${order.user.first_name || ''} ${order.user.last_name || ''}`.trim() : 'N/A')
    }</p>
    <p><strong>Email:</strong> {order.userEmail || order.user?.email || 'N/A'}</p>
    <p><strong>Phone:</strong> {order.userPhone || order.user?.number || 'N/A'}</p>
    <p><strong>Username:</strong> {order.user?.username || 'N/A'}</p>
    <p><strong>User ID:</strong> {order.user?._id || order.user}</p>
  </div>
</div>

          {/* Delivery Information */}
          <div className="detail-card">
            <h3>Delivery Information</h3>
            <div className="detail-info">
              <p><strong>Address:</strong> {order.deliveryAddress}</p>
              <p><strong>Payment Method:</strong> {order.paymentMethod}</p>
              <p><strong>Order Date:</strong> {formatDate(order.createdAt)}</p>
              {order.specialInstructions && (
                <p><strong>Special Instructions:</strong> {order.specialInstructions}</p>
              )}
            </div>
          </div>

          {/* Order Summary */}
          <div className="detail-card">
            <h3>Order Summary</h3>
            <div className="totals">
              <div className="total-row">
                <span>Subtotal:</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className="total-row">
                <span>Tax (10%):</span>
                <span>{formatPrice(order.tax)}</span>
              </div>
              <div className="total-row grand-total">
                <span>Total:</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="items-card">
          <h3>Order Items</h3>
          <div className="items-table-container">
            <table className="items-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={index}>
                    <td className="item-name">
                      <div className="item-info">
                        <span className="item-name-text">{item.name}</span>
                        {item.specialInstructions && (
                          <small className="item-notes">Note: {item.specialInstructions}</small>
                        )}
                      </div>
                    </td>
                    <td className="item-price">{formatPrice(item.price)}</td>
                    <td className="item-quantity">{item.quantity}</td>
                    <td className="item-total">{formatPrice(item.price * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Status Management */}
        <div className="status-management-card">
          <h3>Update Order Status</h3>
          <div className="status-actions">
            {getAvailableStatusUpdates(order.status).map(status => (
              <button
                key={status}
                onClick={() => handleStatusUpdate(status)}
                disabled={updating}
                className={`status-update-btn ${status}`}
              >
                {updating ? 'Updating...' : `Mark as ${getStatusLabel(status)}`}
              </button>
            ))}
            {getAvailableStatusUpdates(order.status).length === 0 && (
              <p className="no-actions">No status updates available for this order</p>
            )}
          </div>
        </div>

        {/* Order Timeline */}
        <div className="timeline-card">
          <h3>Order Timeline</h3>
          <div className="timeline">
            <div className="timeline-item">
              <div className="timeline-dot"></div>
              <div className="timeline-content">
                <strong>Order Placed</strong>
                <span className="timeline-date">{formatDate(order.createdAt)}</span>
              </div>
            </div>
            {order.status !== 'pending' && (
              <div className="timeline-item">
                <div className="timeline-dot"></div>
                <div className="timeline-content">
                  <strong>Status Updated to {getStatusLabel(order.status)}</strong>
                  <span className="timeline-date">{formatDate(order.updatedAt)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminOrderDetails;