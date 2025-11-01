const db = require('../db/knex');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const existingUser = await db('users').where({ email }).first();
    if (existingUser) return res.status(400).json({ message: 'User already exists' });

  const hashedPassword = await bcrypt.hash(password, 10);
  await db('users').insert({ name, email, password: hashedPassword, role: role || 'user' });
  // Fetch the created user to get the id in a DB-agnostic way
  const created = await db('users').where({ email }).first();
  res.status(201).json({ message: 'User registered successfully', userId: created ? created.id : null });
  } catch (err) {
    res.status(500).json({ message: 'Error registering user', error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    // Try users table first
    let user = await db('users').where({ email }).first();
    if (user) {
      if (!(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Invalid credentials' });
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
      return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    }

    // Try members table
    const member = await db('members').where({ email }).first();
    if (!member || !(await bcrypt.compare(password, member.password))) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: member.id, email: member.email, role: 'member' }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: member.id, name: member.name, email: member.email, role: 'member' } });
  } catch (err) {
    res.status(500).json({ message: 'Error logging in', error: err.message });
  }
};

exports.verify = async (req, res) => {
  try {
    if (req.user.role === 'member') {
      const member = await db('members').where({ id: req.user.id }).select('id','name','email').first();
      if (!member) return res.status(404).json({ message: 'User not found' });
      return res.json({ user: { ...member, role: 'member' } });
    }
    const user = await db('users').where({ id: req.user.id }).select('id','name','email','role').first();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Error verifying token', error: err.message });
  }
};

exports.logout = async (req, res) => {
  res.json({ message: 'Logged out successfully' });
};
