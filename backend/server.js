require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const compression = require("compression");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();

app.disable("x-powered-by");

// Rate limiting to prevent brute-force and DoS attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
});

// Middleware
app.use(express.json({ limit: "10kb" }));
app.use(compression());

// ✅ MANUAL CSP HEADER (MOST RELIABLE)
app.use((req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; form-action 'self'"
  );
  next();
});

// Keep helmet for other security headers but disable its CSP
app.use(
  helmet({
    contentSecurityPolicy: false, // Disable helmet's CSP since we're setting it manually
  })
);

// ✅ CORS configuration
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

app.use("/api", limiter);

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/newresto_mern_v1')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('MongoDB connection error:', err));
mongoose.connection.on('connected', () => {
  console.log(`✅ Connected to database: ${mongoose.connection.db.databaseName}`);
});

// Routes
const userRoutes = require('./routes/userRoutes');
const foodRoutes = require('./routes/foodRoutes');
const orderRoutes = require('./routes/orderRoutes');
const logRoutes = require('./routes/logRoutes');
const authRoutes = require('./routes/authRoutes');

app.use('/api/users', userRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/logs', logRoutes);

// Test route
app.get('/api/test', (req, res) => {
  res.json({ message: 'MERN Auth API is running' });
});

// Production error handler
if (process.env.NODE_ENV === "production") {
  app.use((err, req, res, next) => {
    res.status(500).json({ message: "Internal Server Error" });
  });
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


