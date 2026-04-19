const { validationResult } = require('express-validator');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const { enqueueEventNotification } = require('../jobs/producers');
const createEvent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const { title, description, date, location, totalTickets, ticketPrice } = req.body;
    const event = await Event.create({
      title,
      description,
      date,
      location,
      totalTickets,
      availableTickets: totalTickets, 
      ticketPrice,
      organizer: req.user._id,
    });
    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: event,
    });
  } catch (err) {
    next(err);
  }
};
const updateEvent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const event = await Event.findById(req.params.id);
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }
    if (event.organizer.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You can only update events you created.');
    }
    const changes = {};
    const allowedFields = ['title', 'description', 'date', 'location', 'ticketPrice'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined && req.body[field] !== event[field]) {
        changes[field] = { from: event[field], to: req.body[field] };
        event[field] = req.body[field];
      }
    }
    if (req.body.totalTickets !== undefined) {
      const diff = req.body.totalTickets - event.totalTickets;
      event.totalTickets = req.body.totalTickets;
      event.availableTickets = Math.max(0, event.availableTickets + diff);
      changes.totalTickets = { from: event.totalTickets - diff, to: req.body.totalTickets };
    }
    await event.save();
    if (Object.keys(changes).length > 0) {
      await enqueueEventNotification({
        eventId: event._id.toString(),
        eventTitle: event.title,
        changes,
      });
    }
    res.json({
      success: true,
      message: 'Event updated successfully.',
      data: event,
    });
  } catch (err) {
    next(err);
  }
};
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }
    if (event.organizer.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You can only delete events you created.');
    }
    await Event.findByIdAndDelete(req.params.id);
    res.json({
      success: true,
      message: 'Event deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
const getAllEvents = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.upcoming === 'true') {
      filter.date = { $gte: new Date() };
    }
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
      ];
    }
    if (req.query.location) {
      filter.location = { $regex: req.query.location, $options: 'i' };
    }
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const [events, total] = await Promise.all([
      Event.find(filter)
        .populate('organizer', 'name email')
        .sort({ date: 1 })
        .skip(skip)
        .limit(limit),
      Event.countDocuments(filter),
    ]);
    res.json({
      success: true,
      data: events,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
};
const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizer', 'name email');
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }
    res.json({
      success: true,
      data: event,
    });
  } catch (err) {
    next(err);
  }
};
module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
};
