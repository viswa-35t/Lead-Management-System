const express = require('express');
const {
  getSalesTeam,
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/team', getSalesTeam);
router.route('/').get(authorize('admin'), getAllUsers).post(authorize('admin'), createUser);
router
  .route('/:id')
  .put(authorize('admin'), updateUser)
  .delete(authorize('admin'), deleteUser);

module.exports = router;
