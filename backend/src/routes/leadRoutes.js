const express = require('express');
const {
  getScoringConfig,
  createLead,
  getLeads,
  getLeadById,
  updateLead,
  deleteLead,
  assignLead,
  updateLeadStatus,
  recalculateScore,
  addLeadNote,
} = require('../controllers/leadController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/scoring-config', getScoringConfig);
router.route('/').get(getLeads).post(createLead);
router.route('/:id').get(getLeadById).put(updateLead).delete(authorize('admin'), deleteLead);
router.patch('/:id/assign', authorize('admin'), assignLead);
router.patch('/:id/status', updateLeadStatus);
router.post('/:id/score', recalculateScore);
router.post('/:id/notes', addLeadNote);

module.exports = router;
