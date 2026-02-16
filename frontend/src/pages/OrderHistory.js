import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './OrderHistory.css';

function OrderHistory() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');

  const statusOptions = [
    { value: 'all', label: 'All Orders' },
    { value: 'pending', label: 'Pending' },
    { value: 'preparing', label: 'Preparing' },
    { value: 'out_for_delivery', label: 'Out for Delivery' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' }
  ];

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [filterStatus, user]);

  const checkUser = () => {
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token'); // Check for token too
    
    if (!userData || !token) { // Make sure both exist
      navigate('/login');
      return;
    }
    setUser(JSON.parse(userData));
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = localStorage.getItem('token'); // Get token from localStorage
      
      if (!token) {
        setError('No authentication token found. Please login again.');
        navigate('/login');
        return;
      }

      const res = await axios.get('/api/orders/my-orders', {
        headers: { 
          'Authorization': `Bearer ${token}` // Use Authorization header with Bearer token
        }
      });
      
      setOrders(res.data);
    } catch (err) {
      console.error('Fetch orders error:', err);
      console.error('Error response:', err.response?.data);
      
      if (err.response?.status === 401 || err.response?.status === 403) {
        // Token is invalid or expired
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setError('Your session has expired. Please login again.');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(err.response?.data?.message || 'Failed to load orders');
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = filterStatus === 'all' 
    ? orders 
    : orders.filter(order => order.status === filterStatus);

  const formatPrice = (price) => {
    const amount = parseFloat(price);
    return amount.toLocaleString('en-PH', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const formatDate = (dateString) => new Date(dateString).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ED8936',
      preparing: '#4299E1',
      out_for_delivery: '#9F7AEA',
      completed: '#48BB78',
      cancelled: '#F56565'
    };
    return colors[status] || '#A0AEC0';
  };

  const handleReorder = (order) => {
    if (!window.confirm('Add all items from this order to cart?')) return;
    
    // Get existing cart or create new one
    const existingCart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Add items from order to cart
    order.items.forEach(item => {
      const existingItem = existingCart.find(cartItem => cartItem.foodId === item.foodId);
      if (existingItem) {
        existingItem.quantity += item.quantity;
      } else {
        existingCart.push({
          foodId: item.foodId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image
        });
      }
    });
    
    localStorage.setItem('cart', JSON.stringify(existingCart));
    setSuccess('Items added to cart successfully!');
    setTimeout(() => setSuccess(''), 4000);
  };

  const calculateTotalItems = (order) => order.items.reduce((sum, item) => sum + item.quantity, 0);

  if (!user) return <div className="loading">Loading...</div>;

  return (
    <div className="order-history-container">
      <header className="order-history-header">
        <button onClick={() => navigate('/')} className="back-btn-oh">← Back to Home</button>
        <h1>My Orders</h1>
        <button onClick={fetchOrders} className="refresh-btn" disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      <div className="order-history-content">
        {/* Error Alert */}
        {error && <div className="alert error">
          {error}
          <button className="alert-close" onClick={() => setError('')}>×</button>
        </div>}

        {/* Success Alert */}
        {success && <div className="alert success">
          {success}
          <button className="alert-close" onClick={() => setSuccess('')}>×</button>
        </div>}

        {/* Stats */}
        <div className="order-stats">
          <div className="stat-card">
            <h3>Total Orders</h3>
            <div className="stat-number">{orders.length}</div>
          </div>
          <div className="stat-card">
            <h3>Completed</h3>
            <div className="stat-number">{orders.filter(o => o.status === 'completed').length}</div>
          </div>
          <div className="stat-card">
            <h3>Total Spent</h3>
            <div className="stat-number">{formatPrice(orders.reduce((sum, order) => sum + (order.total || 0), 0))}</div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="filter-tabs">
          {statusOptions.map(opt => (
            <button
              key={opt.value}
              className={`filter-tab ${filterStatus === opt.value ? 'active' : ''}`}
              onClick={() => setFilterStatus(opt.value)}
            >
              {opt.label} {opt.value !== 'all' && <span className="count">({orders.filter(o => o.status === opt.value).length})</span>}
            </button>
          ))}
        </div>

        {/* Orders */}
        <div className="orders-list-section">
          {loading ? <div className="loading">Loading orders...</div> :
            filteredOrders.length === 0 ? (
              <div className="no-orders">
                <p>No orders found</p>
                <button onClick={() => navigate('/menu')} className="shop-btn">Start Shopping</button>
              </div>
            ) : (
              <div className="orders-grid">
                {filteredOrders.map(order => (
                  <div key={order._id} className="order-card">
                    <div className="order-header">
                      <div className="order-info">
                        <h3>Order #{order._id.slice(-6)}</h3>
                        <p className="order-date">{formatDate(order.createdAt)}</p>
                      </div>
                      <div className="order-status">
                        <span className="status-badge" style={{ backgroundColor: getStatusColor(order.status) }}>
                          {order.status.replace(/_/g, ' ').toUpperCase()}
                        </span>
                      </div>
                    </div>

                    <div className="order-details">
                      <p><strong>{calculateTotalItems(order)} items</strong>: {order.items.slice(0, 2).map((i, idx) => (
                        <span key={idx}>{i.name} ({i.quantity}){idx < Math.min(2, order.items.length - 1) ? ', ' : ''}</span>
                      ))} {order.items.length > 2 && `+${order.items.length - 2} more`}</p>
                      <div className="order-totals">
                        <div className="total-row"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
                        <div className="total-row"><span>Tax</span><span>{formatPrice(order.tax)}</span></div>
                        <div className="total-row grand-total"><span>Total</span><span>{formatPrice(order.total)}</span></div>
                      </div>
                    </div>

                    <div className="order-footer">
                      <div className="delivery-info">
                        <p><strong>Delivery:</strong> {order.deliveryAddress.slice(0, 50)}...</p>
                        <p><strong>Payment:</strong> {order.paymentMethod}</p>
                      </div>
                      <div className="order-actions">
                        <button className="view-details-btn" onClick={() => setSelectedOrder(order)}>View Details</button>
                        {order.status === 'completed' && <button className="reorder-btn" onClick={() => handleReorder(order)}>Re-order</button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>

      {/* Modal */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Order Details</h2>
              <button className="modal-close" onClick={() => setSelectedOrder(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="order-detail-section">
                <h3>Items</h3>
                <div className="items-table">
                  <table>
                    <thead>
                      <tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((i, idx) => (
                        <tr key={idx}>
                          <td>{i.name}</td>
                          <td>{i.quantity}</td>
                          <td>{formatPrice(i.price)}</td>
                          <td>{formatPrice(i.price * i.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="order-detail-section payment-summary">
                <div className="summary-row"><span>Subtotal</span><span>{formatPrice(selectedOrder.subtotal)}</span></div>
                <div className="summary-row"><span>Tax</span><span>{formatPrice(selectedOrder.tax)}</span></div>
                <div className="summary-row grand-total"><span>Total</span><span>{formatPrice(selectedOrder.total)}</span></div>
              </div>
            </div>
            <div className="modal-footer">
              {/* You can add footer content here */}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderHistory;