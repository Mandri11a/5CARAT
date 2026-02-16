import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import './Checkout.css';

function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(
    location.state?.cart || JSON.parse(localStorage.getItem('cart')) || []
  );
  const [formData, setFormData] = useState({
    deliveryAddress: '',
    paymentMethod: 'cash',
    specialInstructions: ''
  });
  const [loading, setLoading] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderDetails, setOrderDetails] = useState(null);
  const [error, setError] = useState('');

  const paymentMethods = [
    { value: 'cash', label: 'Cash on Delivery' },
    { value: 'card', label: 'Credit/Debit Card' },
    { value: 'online', label: 'Online Payment' }
  ];

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  // Check if user is logged in
useEffect(() => {
  const userData = localStorage.getItem('user');
  const token = localStorage.getItem('token'); // Check for token too
  
  if (!userData || !token) { // Check both user data AND token
    alert('Please login to checkout!');
    navigate('/login');
    return;
  }
  
  const parsedUser = JSON.parse(userData);
  setUser(parsedUser);

  if (parsedUser.address) {
    setFormData(prev => ({ ...prev, deliveryAddress: parsedUser.address }));
  }
}, [navigate]);
  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Calculate totals
  const calculateTotals = () => {
    const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
    const tax = subtotal * 0.1;
    const total = subtotal + tax;
    return {
      subtotal: subtotal.toFixed(2),
      tax: tax.toFixed(2),
      total: total.toFixed(2)
    };
  };

  const totals = calculateTotals();

  // Format price
  const formatPrice = (price) => `₱${parseFloat(price).toFixed(2)}`;

  // Place order handler
const handlePlaceOrder = async () => {
  if (cart.length === 0) {
    setError('Your cart is empty!');
    return;
  }
  if (!formData.deliveryAddress.trim()) {
    setError('Delivery address is required');
    return;
  }

  try {
    setLoading(true);
    setError('');
    
    const token = localStorage.getItem('token');
    const userData = JSON.parse(localStorage.getItem('user')); // Get user data
    
    if (!token) {
      setError('No token found. Please login again.');
      navigate('/login');
      return;
    }

    if (!userData) {
      setError('User data not found. Please login again.');
      navigate('/login');
      return;
    }

    const orderData = {
      items: cart.map(item => ({ 
        foodId: item.foodId, 
        quantity: item.quantity,
        price: item.price,
        name: item.name 
      })),
      paymentMethod: formData.paymentMethod,
      deliveryAddress: formData.deliveryAddress,
      specialInstructions: formData.specialInstructions,
      // Add user information that the Order model requires
      userName: userData.name || `${userData.first_name} ${userData.last_name}`,
      userEmail: userData.email,
      userId: userData.id || userData._id
    };

    console.log('Sending order data:', orderData); // Debug

    const res = await axios.post('/api/orders', orderData, {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    setOrderPlaced(true);
    setOrderDetails(res.data.order);
    localStorage.removeItem('cart');
    setCart([]);
  } catch (err) {
    console.error('Order error:', err);
    console.error('Error response:', err.response?.data);
    setError(err.response?.data?.message || 'Failed to place order. Please try again.');
  } finally {
    setLoading(false);
  }
};

  if (!user) return <div className="loading">Loading...</div>;

  // Order success screen
  if (orderPlaced && orderDetails) {
    return (
      <div className="order-success-container">
        <div className="order-success-card">
          <div className="success-icon">🎉</div>
          <h1>Order Placed Successfully!</h1>
          <p>Thank you for your order, {user.name}!</p>

          <div className="order-summary">
            <h3>Order Details</h3>
            <div className="order-info">
              <p><strong>Order ID:</strong> #{orderDetails._id.substring(18)}</p>
              <p><strong>Total Amount:</strong> {formatPrice(orderDetails.total)}</p>
              <p><strong>Payment Method:</strong> {orderDetails.paymentMethod}</p>
              <p><strong>Delivery Address:</strong> {orderDetails.deliveryAddress}</p>
              <p><strong>Status:</strong> <span className="status-badge pending">Pending</span></p>
            </div>
          </div>

          <div className="success-actions">
            <button onClick={() => navigate('/menu')} className="continue-shopping-btn">
              Continue Shopping
            </button>
            <button onClick={() => navigate('/orders')} className="view-orders-btn">
              View My Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main checkout page
  return (
    <div className="checkout-container">
      <header className="checkout-header">
        <button onClick={() => navigate('/menu')} className="back-btn">← Back to Menu</button>
        <h1>Checkout</h1>
      </header>

      <div className="checkout-content">
        {error && (
          <div className="alert error">
            {error}
            <button onClick={() => setError('')} className="alert-close">×</button>
          </div>
        )}

        <div className="checkout-grid">
          {/* Order Summary */}
          <div className="order-summary-section">
            <h2>Order Summary</h2>
            <div className="cart-items-list">
              {cart.length === 0 ? (
                <p className="empty-cart">Your cart is empty</p>
              ) : cart.map(item => (
                <div key={item.foodId} className="checkout-item">
                  <div className="item-info">
                    <h4>{item.name}</h4>
                    <p>{formatPrice(item.price)} × {item.quantity}</p>
                  </div>
                  <div className="item-total">{formatPrice(item.price * item.quantity)}</div>
                </div>
              ))}
            </div>

            <div className="totals-section">
              <div className="total-row"><span>Subtotal</span><span>{formatPrice(totals.subtotal)}</span></div>
              <div className="total-row"><span>Tax (10%)</span><span>{formatPrice(totals.tax)}</span></div>
              <div className="total-row grand-total"><span>Total</span><span>{formatPrice(totals.total)}</span></div>
            </div>
          </div>

          {/* Checkout Form */}
          <div className="checkout-form-section">
            <h2>Delivery & Payment</h2>
            <div className="user-info-card">
              <h3>Your Information</h3>
              <p><strong>Name:</strong> {user.name}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Phone:</strong> {user.phone || 'Not provided'}</p>
            </div>

            <form className="checkout-form">
              <div className="form-group">
                <label>Delivery Address *</label>
                <textarea
                  name="deliveryAddress"
                  value={formData.deliveryAddress}
                  onChange={handleInputChange}
                  placeholder="Enter your complete delivery address"
                  rows="3"
                  required
                />
                <small>Make sure your address is correct for delivery</small>
              </div>

              <div className="form-group">
                <label>Payment Method *</label>
                <div className="payment-options">
                  {paymentMethods.map(method => (
                    <label key={method.value} className="payment-option">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.value}
                        checked={formData.paymentMethod === method.value}
                        onChange={handleInputChange}
                      />
                      <span>{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Special Instructions (Optional)</label>
                <textarea
                  name="specialInstructions"
                  value={formData.specialInstructions}
                  onChange={handleInputChange}
                  placeholder="Any special requests or instructions for your order..."
                  rows="2"
                />
              </div>

              <div className="form-group terms-group">
                <label className="checkbox-label">
                  <input type="checkbox" required />
                  <span>I agree to the terms and conditions</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={loading || cart.length === 0}
                className="place-order-btn"
              >
                {loading ? 'Processing...' : `Place Order - ${formatPrice(totals.total)}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
