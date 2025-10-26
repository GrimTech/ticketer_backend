const express = require('express');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const app = express();

// Middleware
app.use(cors()); // Allow requests from React app
app.use(express.json()); // Parse JSON bodies

// In-memory data (instead of database)
let users = [
  { id: 1, email: 'test@example.com', password: 'password' }, // Plaintext for demo; use bcrypt in production
];
let tickets = [
  {
    id: '1',
    title: 'Fix login bug',
    description: 'Login page crashes',
    status: 'open',
    priority: 'high',
    createdAt: '2025-10-26T08:53:00Z',
  },
];

// JWT secret (store in environment variable for production)
const JWT_SECRET = 'your-secret-key';

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' });
  res.json({
    accessToken: token,
    user: { id: user.id, email: user.email },
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });
});

app.post('/auth/register', (req, res) => {
  const { email, password } = req.body;
  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ error: 'Email already exists' });
  }
  const newUser = { id: users.length + 1, email, password };
  users.push(newUser);
  const token = jwt.sign({ userId: newUser.id, email }, JWT_SECRET, { expiresIn: '1h' });
  res.status(201).json({
    accessToken: token,
    user: { id: newUser.id, email },
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });
});

// Ticket Routes (Protected)
app.get('/tickets', authenticateToken, (req, res) => {
  res.json(tickets);
});

app.post('/tickets', authenticateToken, (req, res) => {
  const { title, description, status, priority } = req.body;
  if (!title || !['open', 'in_progress', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'Title and valid status are required' });
  }
  const newTicket = {
    id: String(tickets.length + 1),
    title,
    description: description || '',
    status,
    priority: priority || 'medium',
    createdAt: new Date().toISOString(),
  };
  tickets.push(newTicket);
  res.status(201).json(newTicket);
});

app.put('/tickets/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { title, description, status, priority } = req.body;
  if (!title || !['open', 'in_progress', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'Title and valid status are required' });
  }
  const ticket = tickets.find((t) => t.id === id);
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  ticket.title = title;
  ticket.description = description || '';
  ticket.status = status;
  ticket.priority = priority || ticket.priority;
  ticket.updatedAt = new Date().toISOString();
  res.json(ticket);
});

app.delete('/tickets/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const index = tickets.findIndex((t) => t.id === id);
  if (index === -1) return res.status(404).json({ error: 'Ticket not found' });
  tickets.splice(index, 1);
  res.status(204).send();
});

// Start server
app.listen(3000, () => {
  console.log('Backend running on http://localhost:3000');
});