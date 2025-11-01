const db = require('../db/knex');

exports.getAll = async (req,res)=>{
  try{
    // Admins see all issues; members see only their issues
    let q = db('issues')
      .join('books','issues.book_id','books.id')
      .join('members','issues.member_id','members.id')
      .select('issues.*','books.title as book_title','books.author as book_author','members.name as member_name')
      .orderBy('issues.created_at','desc');
    if (req.user.role === 'member') q = q.where('issues.member_id', req.user.id);
    const issues = await q;
    res.json(issues);
  }catch(err){ res.status(500).json({ message:'Error fetching issues', error: err.message }); }
};

exports.getById = async (req,res)=>{
  try{
    const issue = await db('issues')
      .join('books','issues.book_id','books.id')
      .join('members','issues.member_id','members.id')
      .select('issues.*','books.title as book_title','members.name as member_name')
      .where('issues.id', req.params.id)
      .first();
    if(!issue) return res.status(404).json({ message:'Issue not found' });
    // If requester is a member, ensure they own this issue
    if (req.user.role === 'member' && issue.member_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
    res.json(issue);
  }catch(err){ res.status(500).json({ message:'Error fetching issue', error: err.message }); }
};

exports.create = async (req,res)=>{
  try{
    const { book_id, member_id, due_date } = req.body;
    const book = await db('books').where({ id:book_id }).first();
    if(!book) return res.status(400).json({ message:'Book not found' });

    const member = await db('members').where({ id:member_id }).first();
    if(!member) return res.status(404).json({ message:'Member not found' });

    // Prevent a member from having more than one issued book at a time
    const alreadyIssued = await db('issues').where({ member_id }).andWhere('status', 'issued').first();
    if (alreadyIssued) return res.status(400).json({ message: 'Member already has an issued book' });

    // Optional: check if the book is currently available before creating a request
    if (book.available <= 0) return res.status(400).json({ message: 'Book not available' });

    // Create a request. Admin must approve to convert to 'issued'
    await db('issues').insert({ book_id, member_id, due_date, status:'requested', issue_date: null });

    const issue = await db('issues')
      .join('books','issues.book_id','books.id')
      .join('members','issues.member_id','members.id')
      .select('issues.*','books.title as book_title','members.name as member_name')
      .where('issues.book_id', book_id)
      .andWhere('issues.member_id', member_id)
      .orderBy('issues.id', 'desc')
      .first();

    // Attach a friendly message while preserving the issue object shape
    issue.message = 'Request submitted — waiting for admin approval';
    res.status(201).json(issue);
  }catch(err){ res.status(500).json({ message:'Error issuing book', error: err.message }); }
};

exports.approveIssue = async (req, res) => {
  try {
    // only admin can approve
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

    const id = req.params.id;
    const issue = await db('issues').where({ id }).first();
    if (!issue) return res.status(404).json({ message: 'Issue not found' });
    if (issue.status === 'issued') return res.status(400).json({ message: 'Already issued' });

    // Check availability
    const book = await db('books').where({ id: issue.book_id }).first();
    if (!book || book.available <= 0) return res.status(400).json({ message: 'Book not available' });

    // Update issue to issued and decrement available
    await db('issues').where({ id }).update({ status: 'issued', issue_date: db.fn.now(), updated_at: db.fn.now() });
    await db('books').where({ id: issue.book_id }).decrement('available', 1);

    const updatedIssue = await db('issues')
      .join('books','issues.book_id','books.id')
      .join('members','issues.member_id','members.id')
      .select('issues.*','books.title as book_title','members.name as member_name')
      .where('issues.id', id)
      .first();

    updatedIssue.message = 'Issue approved and book issued';
    res.json(updatedIssue);
  } catch (err) { res.status(500).json({ message: 'Error approving issue', error: err.message }); }
};

exports.rejectIssue = async (req, res) => {
  try {
    // only admin can reject
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });

    const id = req.params.id;
    const issue = await db('issues').where({ id }).first();
    if (!issue) return res.status(404).json({ message: 'Issue not found' });
    if (issue.status === 'issued') return res.status(400).json({ message: 'Cannot reject an already issued request' });

    // delete the request from DB
    await db('issues').where({ id }).del();

    res.json({ message: 'Request rejected and removed', id: Number(id) });
  } catch (err) { res.status(500).json({ message: 'Error rejecting issue', error: err.message }); }
};

exports.returnBook = async (req,res)=>{
  try{
    const issue = await db('issues').where({ id:req.params.id }).first();
    if(!issue) return res.status(404).json({ message:'Issue not found' });
  // Only admins can perform returns
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Forbidden' });
    if (issue.status === 'returned') return res.status(400).json({ message:'Book already returned' });
    if (issue.status !== 'issued') return res.status(400).json({ message: 'Only issued books can be returned' });

    await db('issues').where({ id:req.params.id }).update({ return_date: db.fn.now(), status:'returned', updated_at: db.fn.now() });
    await db('books').where({ id:issue.book_id }).increment('available',1);

    const updatedIssue = await db('issues')
      .join('books','issues.book_id','books.id')
      .join('members','issues.member_id','members.id')
      .select('issues.*','books.title as book_title','members.name as member_name')
      .where('issues.id', req.params.id)
      .first();
    updatedIssue.message = 'Book returned successfully';
    res.json(updatedIssue);
  }catch(err){ res.status(500).json({ message:'Error returning book', error: err.message }); }
};

exports.getOverdue = async (req,res)=>{
  try{
    const overdue = await db('issues')
      .join('books','issues.book_id','books.id')
      .join('members','issues.member_id','members.id')
      .select('issues.*','books.title as book_title','members.name as member_name','members.email as member_email')
      .where('issues.status','issued')
      .where('issues.due_date','<', db.fn.now())
      .orderBy('issues.due_date','asc');
    res.json(overdue);
  }catch(err){ res.status(500).json({ message:'Error fetching overdue books', error: err.message }); }
};
