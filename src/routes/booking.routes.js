const express = require('express');
const { body } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createBooking,
  getMyBookings,
  cancelBooking,
} = require('../controllers/booking.controller');
const router = express.Router();
router.use(authenticate);
router.use(authorize('customer'));
router.post(
  '/',
  [
    body('eventId').isMongoId().withMessage('Valid event ID is required'),
    body('ticketCount')
      .isInt({ min: 1 })
      .withMessage('Must book at least 1 ticket'),
  ],
  createBooking
);
router.get('/', getMyBookings);
router.delete('/:id', cancelBooking);
module.exports = router;
