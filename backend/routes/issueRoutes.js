const express = require('express');
const router = express.Router();
const issueController = require('../controllers/issueController');
const authenticateToken = require('../middlewares/authMiddleware');

router.use(authenticateToken);

router.get('/', issueController.getAll);
router.get('/:id', issueController.getById);
router.post('/', issueController.create);
router.put('/:id/approve', issueController.approveIssue);
router.put('/:id/reject', issueController.rejectIssue);
router.put('/:id/return', issueController.returnBook);
router.get('/overdue', issueController.getOverdue);

module.exports = router;
