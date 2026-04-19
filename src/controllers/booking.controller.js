const { validationResult } = require('express-validator');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const { enqueueBookingConfirmation } = require('../jobs/producers');
const createBooking = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const { eventId, ticketCount } = req.body;
    const event = await Event.findById(eventId);
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }
    if (event.availableTickets < ticketCount) {
      throw new ApiError(400, `Only ${event.availableTickets} tickets are available.`);
    }
    if (new Date(event.date) < new Date()) {
      throw new ApiError(400, 'Cannot book tickets for a past event.');
    }
    const totalAmount = event.ticketPrice * ticketCount;
    const updatedEvent = await Event.findOneAndUpdate(
      { _id: eventId, availableTickets: { $gte: ticketCount } },
      { $inc: { availableTickets: -ticketCount } },
      { new: true }
    );
    if (!updatedEvent) {
      throw new ApiError(400, 'Tickets are no longer available. Please try again.');
    }
    const booking = await Booking.create({
      event: eventId,
      customer: req.user._id,
      ticketCount,
      totalAmount,
      status: 'confirmed',
    });
    await enqueueBookingConfirmation({
      bookingId: booking._id.toString(),
      customerName: req.user.name,
      customerEmail: req.user.email,
      eventTitle: updatedEvent.title,
      ticketCount,
      totalAmount,
    });
    await booking.populate('event', 'title date location');
    res.status(201).json({
      success: true,
      message: 'Booking confirmed! A confirmation email will be sent shortly.',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
};
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('event', 'title date location ticketPrice organizer')
      .sort({ createdAt: -1 });
    res.json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (err) {
    next(err);
  }
};
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      throw new ApiError(404, 'Booking not found.');
    }
    if (booking.customer.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You can only cancel your own bookings.');
    }
    if (booking.status === 'cancelled') {
      throw new ApiError(400, 'This booking is already cancelled.');
    }
    booking.status = 'cancelled';
    await booking.save();
    await Event.findByIdAndUpdate(booking.event, {
      $inc: { availableTickets: booking.ticketCount }
    });
    res.json({
      success: true,
      message: 'Booking cancelled successfully. Tickets have been released.',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
};
module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
