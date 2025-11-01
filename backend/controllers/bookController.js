const db = require('../db/knex');

exports.getAll = async (req, res) => {
  try { const books = await db('books').whereNull('deleted_at'); res.json(books); }
  catch (err) { res.status(500).json({ message:'Error fetching books', error: err.message }); }
};

exports.getById = async (req, res) => {
  try { 
    const book = await db('books').where({ id: req.params.id }).first();
    if(!book) return res.status(404).json({ message:'Book not found' });
    res.json(book);
  } catch(err){ res.status(500).json({ message:'Error fetching book', error: err.message }); }
};

exports.create = async (req,res)=>{
  try{
    const { title, author, isbn, quantity } = req.body;
    if(!title||!author||!isbn) return res.status(400).json({message:'Missing fields'});
    await db('books').insert({ title, author, isbn, quantity, available: quantity });
    // Fetch by ISBN to obtain the created record (DB-agnostic)
    const book = await db('books').where({ isbn }).first();
    res.status(201).json(book);
  }catch(err){ res.status(500).json({ message:'Error creating book', error: err.message }); }
};

exports.update = async (req,res)=>{
  try{
    const { title, author, isbn, quantity } = req.body;
    const book = await db('books').where({ id: req.params.id }).first();
    if(!book) return res.status(404).json({ message:'Book not found' });

    const availableDiff = quantity - book.quantity;
    await db('books').where({ id:req.params.id }).update({ title, author, isbn, quantity, available: book.available + availableDiff, updated_at: db.fn.now() });
    const updatedBook = await db('books').where({ id:req.params.id }).first();
    res.json(updatedBook);
  }catch(err){ res.status(500).json({ message:'Error updating book', error: err.message }); }
};

exports.delete = async (req,res)=>{
  try{
    // Hard delete the book (issues referencing it will be removed if FK cascade is set)
    await db('books').where({ id:req.params.id }).del();
    res.json({ message:'Book deleted successfully' });
  }
  catch(err){ res.status(500).json({ message:'Error deleting book', error: err.message }); }
};
