const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken'); // ADD THIS - require jwt
const User = require('../models/User');
const logger = require('../middleware/logger');

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { 
      username, 
      password, 
      first_name, 
      middle_name, 
      last_name, 
      email, 
      number, 
      address 
    } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ 
        message: 'Username or email already exists' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      username,
      password: hashedPassword,
      first_name,
      middle_name: middle_name || '',
      last_name,
      email,
      number,
      address,
      user_role: 'user'
    });

    const newUser = await user.save();
    
    if (req.ip) {
      await logger.userRegistered(newUser, req.ip);
    }
    
    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        name: `${newUser.first_name} ${newUser.last_name}`,
        role: newUser.user_role,
        phone: newUser.number,
        address: newUser.address
      }
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Login user - UPDATED WITH JWT TOKEN
// Login user - UPDATED WITH JWT TOKEN
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Find user
    const user = await User.findOne({ 
      $or: [{ username }, { email: username }] 
    });
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Check password with bcrypt
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    console.log('JWT_SECRET from env:', process.env.JWT_SECRET); // ADD THIS - verify secret is loaded
    
    // GENERATE JWT TOKEN
    const token = jwt.sign(
      { 
        id: user._id, 
        username: user.username,
        role: user.user_role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    console.log('Generated token:', token); // ADD THIS - verify token is created
    
    // LOG THE ACTION
    if (req.ip) {
      await logger.userLoggedIn(user, req.ip);
    }
    
    // RETURN TOKEN ALONG WITH USER DATA
    res.json({
      message: 'Login successful',
      token: token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        name: `${user.first_name} ${user.last_name}`,
        role: user.user_role,
        phone: user.number,
        address: user.address
      }
    });
  } catch (err) {
    console.error('Login error:', err); // ADD THIS
    res.status(500).json({ message: err.message });
  }
});

// ... rest of your routes remain the same ...

// Get all users (for testing - should be admin only in production)
router.get('/', async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update user profile
router.put('/:id', async (req, res) => {
  try {
    const { 
      first_name, 
      middle_name, 
      last_name, 
      email, 
      number, 
      address 
    } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const oldData = { ...user.toObject() };
    
    user.first_name = first_name || user.first_name;
    user.middle_name = middle_name !== undefined ? middle_name : user.middle_name;
    user.last_name = last_name || user.last_name;
    user.email = email || user.email;
    user.number = number || user.number;
    user.address = address || user.address;

    const updatedUser = await user.save();
    
    // LOG THE ACTION - ADD THIS
    if (req.ip) {
      // We need user info - get from header or create minimal object
      const userHeader = req.headers['x-user-data'];
      if (userHeader) {
        const userData = JSON.parse(userHeader);
        await logger.userUpdated(userData, updatedUser, req.ip);
      }
    }
    
    res.json({
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update password
router.put('/:id/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Check current password with bcrypt
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();
    
    res.json({
      message: 'Password updated successfully'
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin-only: Update user role
router.put('/:id/role', async (req, res) => {
  try {
    const { user_role } = req.body;
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const oldRole = user.user_role;
    user.user_role = user_role;
    
    const updatedUser = await user.save();
    
    // LOG THE ACTION - ADD THIS
    const userHeader = req.headers['x-user-data'];
    if (userHeader && req.ip) {
      const adminData = JSON.parse(userHeader);
      await logger.adminAction(
        adminData, 
        `Changed user role from ${oldRole} to ${user_role}`,
        { _id: user._id, type: 'user' },
        req.ip
      );
    }
    
    res.json({
      message: 'User role updated successfully',
      user: updatedUser
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin-only: Delete user
router.delete('/:id', async (req, res) => {
  try {
    const userToDelete = await User.findById(req.params.id);
    
    if (!userToDelete) {
      return res.status(404).json({ message: 'User not found' });
    }

    await userToDelete.deleteOne();
    
    // LOG THE ACTION - ADD THIS
    const userHeader = req.headers['x-user-data'];
    if (userHeader && req.ip) {
      const adminData = JSON.parse(userHeader);
      await logger.adminAction(
        adminData, 
        `Deleted user: ${userToDelete.username}`,
        { _id: userToDelete._id, type: 'user' },
        req.ip
      );
    }
    
    res.json({
      message: 'User deleted successfully'
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;