const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Food = require('../models/Food');
const User = require('../models/User');
const logger = require('../middleware/logger');
const verifyToken = require("../middleware/authMiddleware");


router.post('/', verifyToken, async (req, res) => {
  try {
    const { items, paymentMethod, deliveryAddress, specialInstructions } = req.body;

    const userData = req.user; // This comes from JWT - has id, username, role

    const dbUser = await User.findById(userData.id); // Get full user from database
    if (!dbUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      const food = await Food.findById(item.foodId);

      if (!food || !food.isAvailable || food.stock < item.quantity) {
        return res.status(400).json({
          message: `Item "${food?.name || item.foodId}" is unavailable or out of stock`
        });
      }

      const itemTotal = food.price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        food: food._id,
        name: food.name,
        quantity: item.quantity,
        price: food.price
      });

      food.stock -= item.quantity;
      await food.save();
    }

    const tax = subtotal * 0.1;
    const total = subtotal + tax;

    // FIX: Get the name from dbUser instead of userData
    const fullName = `${dbUser.first_name} ${dbUser.last_name}`.trim();

    const order = new Order({
      user: userData.id,
      userName: fullName, // Now this will have the actual name
      userEmail: dbUser.email, // Get email from dbUser
      userPhone: dbUser.number || 'N/A',
      items: orderItems,
      subtotal,
      tax,
      total,
      paymentMethod: paymentMethod || 'cash',
      deliveryAddress: deliveryAddress || dbUser.address || 'Address not provided',
      specialInstructions: specialInstructions || '',
      status: 'pending'
    });

    const newOrder = await order.save();

    if (req.ip) {
      await logger.orderCreated({
        id: userData.id,
        username: userData.username,
        name: fullName
      }, newOrder, req.ip);
    }

    res.status(201).json({
      message: 'Order placed successfully',
      order: newOrder
    });

  } catch (err) {
    console.error('Order error:', err);
    res.status(400).json({ message: err.message });
  }
});


/* =======================
   MY ORDERS
======================= */
router.get('/my-orders', verifyToken, async (req, res) => {
  try {

    // ✅ From JWT
    const userData = req.user;

    const orders = await Order.find({ user: userData.id })
      .sort({ createdAt: -1 })
      .populate('items.food', 'name image');

    res.json(orders);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


/* =======================
   ALL ORDERS (ADMIN)
======================= */
router.get('/all', verifyToken, async (req, res) => {
  try {

    // ✅ From JWT
    const userData = req.user;

    const dbUser = await User.findById(userData.id);

    if (!dbUser || dbUser.user_role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate('user', 'username email')
      .populate('items.food', 'name image');

    res.json(orders);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* =======================
   GET SINGLE ORDER (ADMIN)
======================= */
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const userData = req.user;

    const dbUser = await User.findById(userData.id);
    if (!dbUser || dbUser.user_role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const order = await Order.findById(req.params.id)
      .populate('user', 'username email first_name last_name number') // Get all fields
      .populate('items.food', 'name image category');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);

  } catch (err) {
    console.error('Error fetching single order:', err);
    res.status(500).json({ message: err.message });
  }
});

/* =======================
   UPDATE STATUS (ADMIN)
======================= */
router.put('/:id/status', verifyToken, async (req, res) => {
  try {

    const { status } = req.body;

    const validStatuses = [
      'pending',
      'preparing',
      'out_for_delivery',
      'completed',
      'cancelled'
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    // ✅ From JWT
    const userData = req.user;

    const dbUser = await User.findById(userData.id);

    if (!dbUser || dbUser.user_role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const oldStatus = order.status;

    order.status = status;
    order.updatedAt = Date.now();

    const updatedOrder = await order.save();

    if (req.ip) {
      await logger.orderStatusUpdated({
        id: userData.id,
        username: userData.username,
        name: userData.name
      }, updatedOrder, oldStatus, status, req.ip);
    }

    res.json({
      message: 'Order status updated',
      order: updatedOrder
    });

  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
