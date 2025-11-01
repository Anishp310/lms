const db = require('../db/knex');

exports.getAll = async (req, res) => {
  try {
    // Admins can see all members. Regular members only see themselves.
    if (req.user && req.user.role === 'admin') {
      const members = await db('members').whereNull('deleted_at');
      return res.json(members);
    }
    // member role
    const member = await db('members').where({ id: req.user.id }).first();
    if (!member) return res.status(404).json({ message: 'Member not found' });
    // return as array so frontend list remains compatible
    member.message = 'Fetched member';
    return res.json([member]);
  } catch (err) {
    res.status(500).json({ message:'Error fetching members', error: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const member = await db('members').where({ id: req.params.id }).first();
    if (!member) return res.status(404).json({ message: 'Member not found' });
    // If not admin, prevent viewing other members
    if (req.user.role !== 'admin' && parseInt(req.params.id, 10) !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    member.message = 'Fetched member';
    res.json(member);
  } catch(err){ res.status(500).json({ message:'Error fetching member', error: err.message }); }
};

const bcrypt = require('bcrypt');

exports.create = async (req, res) => {
  try {
    // Only admins can create members
    if (!req.user || req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'name, email and password are required' });
    const hashed = await bcrypt.hash(password, 10);
    await db('members').insert({ name, email, phone, password: hashed, join_date: db.fn.now() });
    const member = await db('members').where({ email }).first();
    member.message = 'Member created successfully';
    res.status(201).json(member);
  } catch(err){ res.status(500).json({ message:'Error creating member', error: err.message }); }
};

exports.update = async (req,res)=>{
  try{
    const { name, email, phone } = req.body;
    // Admins can update any member; members can update only themselves
    if (req.user.role !== 'admin' && parseInt(req.params.id, 10) !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
    await db('members').where({ id:req.params.id }).update({ name, email, phone, updated_at: db.fn.now() });
    const updatedMember = await db('members').where({ id:req.params.id }).first();
    updatedMember.message = 'Member updated successfully';
    res.json(updatedMember);
  }catch(err){ res.status(500).json({ message:'Error updating member', error: err.message }); }
};

exports.delete = async (req,res)=>{
  try{
    // Only admins can delete members
    if (!req.user || req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    // Hard delete the member (cascade will remove related issues if configured)
    await db('members').where({ id:req.params.id }).del();
    res.json({ message:'Member deleted successfully' });
  }
  catch(err){ res.status(500).json({ message:'Error deleting member', error: err.message }); }
};
