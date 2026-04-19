const express = require('express');
const { body } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createEvent,
  updateEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
} = require('../controllers/event.controller');
const router = express.Router();
router.use(authenticate);
router.get('/', getAllEvents);
router.get('/:id', getEventById);
router.post(
  '/',
  authorize('organizer'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('date').isISO8601().withMessage('Valid date is required (ISO 8601 format)'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('totalTickets')
      .isInt({ min: 1 })
      .withMessage('Total tickets must be at least 1'),
    body('ticketPrice')
      .isFloat({ min: 0 })
      .withMessage('Ticket price must be a non-negative number'),
  ],
  createEvent
);
router.put(
  '/:id',
  authorize('organizer'),
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
    body('date').optional().isISO8601().withMessage('Valid date is required'),
    body('location').optional().trim().notEmpty().withMessage('Location cannot be empty'),
    body('totalTickets').optional().isInt({ min: 1 }).withMessage('Must have at least 1 ticket'),
    body('ticketPrice').optional().isFloat({ min: 0 }).withMessage('Price must be non-negative'),
  ],
  updateEvent
);
router.delete('/:id', authorize('organizer'), deleteEvent);
module.exports = router;
