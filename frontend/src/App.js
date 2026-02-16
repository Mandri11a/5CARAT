import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Menu from './pages/Menu';
import FoodManagement from './pages/FoodManagement';
import Checkout from './pages/Checkout'; 
import OrderHistory from './pages/OrderHistory';
import AdminOrders from './pages/AdminOrders';
import AdminOrderDetails from './pages/AdminOrderDetails';
import AdminLogs from './pages/AdminLogs';
import AboutUs from './pages/AboutUs';
import './App.css';
                                 
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/admin/foods" element={<FoodManagement />} />
        <Route path="/checkout" element={<Checkout />} /> {/* Add this */}
        <Route path="/orders" element={<OrderHistory />} />
        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/admin/orders/:id" element={<AdminOrderDetails />} />
        <Route path="/admin/logs" element={<AdminLogs />} />
        <Route path="/aboutus" element={<AboutUs />} />
      </Routes>
    </Router>
  );
}

export default App;