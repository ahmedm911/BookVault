const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
// Environment variables hardcoded below as per request


const app = express();
app.use(express.json());
app.use(cors());

// MongoDB Connection
mongoose.connect("mongodb://ahmad33:Ahmad676869@ac-fruvrko-shard-00-00.fa736id.mongodb.net:27017,ac-fruvrko-shard-00-01.fa736id.mongodb.net:27017,ac-fruvrko-shard-00-02.fa736id.mongodb.net:27017/BookVault?replicaSet=atlas-2zj0p3-shard-0&ssl=true&authSource=admin&retryWrites=true&w=majority")
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// User Model
const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  books: { type: Array, default: [] },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Transporter for emails
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: "am9752014@gmail.com",
    pass: "rercccmgiffcpesz",
  },
});

// Register Endpoint
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      firstName,
      lastName,
      email: email.toLowerCase(),
      password: hashedPassword
    });

    await user.save();
    
    const token = jwt.sign({ id: user._id }, "your_super_secret_key_123", { expiresIn: '1d' });
    res.status(201).json({ 
      ok: true, 
      user: { id: user._id, name: `${user.firstName} ${user.lastName}`, email: user.email },
      token 
    });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed. ' + error.message });
  }
});

// Login Endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign({ id: user._id }, "your_super_secret_key_123", { expiresIn: '1d' });
    res.status(200).json({ 
      ok: true, 
      user: { id: user._id, name: `${user.firstName} ${user.lastName}`, email: user.email },
      token 
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed.' });
  }
});

// Check User Endpoint
app.post('/api/auth/check-user', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      res.status(200).json({ exists: true });
    } else {
      res.status(404).json({ exists: false });
    }
  } catch (error) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// Reset Password Endpoint
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();
    res.status(200).json({ ok: true, message: 'Password reset successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

// Email Reset Code Endpoint
app.post('/api/send-reset-code', async (req, res) => {
  const { email, code } = req.body;

  if (!email || !code) {
    return res.status(400).json({ error: 'Email and code are required.' });
  }

  const mailOptions = {
    from: "am9752014@gmail.com",
    to: email,
    subject: 'BookVault Password Reset Code',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #4f46e5; text-align: center;">BookVault</h2>
        <p>Hello,</p>
        <p>You requested a password reset for your BookVault account. Use the code below to reset your password:</p>
        <div style="background: #f8fafc; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1e293b; border-radius: 8px; margin: 20px 0;">
          ${code}
        </div>
        <p>This code will expire in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;">
        <p style="font-size: 12px; color: #64748b; text-align: center;">
          &copy; 2024 BookVault. All rights reserved.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    res.status(200).json({ message: 'Email sent successfully.' });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send email.' });
  }
});

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  jwt.verify(token, "your_super_secret_key_123", (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
};

// --- Books Endpoints ---

// Get all books for a user
app.get('/api/books', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user.books);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch books.' });
  }
});

// Add a book
app.post('/api/books', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const newBook = {
      id: Date.now().toString(),
      ...req.body,
      addedAt: new Date().toISOString()
    };

    user.books.unshift(newBook);
    await user.save();
    res.status(201).json(newBook);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add book.' });
  }
});

// Toggle read status or update book
app.patch('/api/books/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const bookIndex = user.books.findIndex(b => b.id === req.params.id);
    if (bookIndex === -1) return res.status(404).json({ error: 'Book not found.' });

    // Update fields provided in body (usually just status)
    user.books[bookIndex] = { ...user.books[bookIndex], ...req.body };
    
    // Mark the books array as modified so Mongoose saves it
    user.markModified('books');
    await user.save();
    
    res.json(user.books[bookIndex]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update book.' });
  }
});

// Delete a book
app.delete('/api/books/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.books = user.books.filter(b => b.id !== req.params.id);
    await user.save();
    res.json({ message: 'Book deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete book.' });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
