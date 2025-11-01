const db = require('../db/knex');

exports.getStats = async (req,res)=>{
  try{
  const totalBooks = await db('books').whereNull('deleted_at').sum('quantity as total').first();
  const availableBooks = await db('books').whereNull('deleted_at').sum('available as total').first();
  const totalMembers = await db('members').whereNull('deleted_at').count('* as count').first();
    const issuedBooks = await db('issues').where('status','issued').count('* as count').first();
    const overdueBooks = await db('issues').where('status','issued').where('due_date','<', db.fn.now()).count('* as count').first();

    res.json({
      totalBooks: totalBooks.total || 0,
      availableBooks: availableBooks.total || 0,
      totalMembers: totalMembers.count || 0,
      issuedBooks: issuedBooks.count || 0,
      overdueBooks: overdueBooks.count || 0
    });
  }catch(err){ res.status(500).json({ message:'Error fetching statistics', error: err.message }); }
};
