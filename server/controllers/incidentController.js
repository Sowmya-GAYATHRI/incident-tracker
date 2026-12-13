const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Incident = require('../models/Incident');

const checkErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    return true;
  }
  return false;
};

exports.createIncident = async (req, res, next) => {
  try {
    if (checkErrors(req, res)) return;
    const { title, description, severity, assignee } = req.body;
    const incident = await Incident.create({
      title, description, severity, assignee: assignee || null, createdBy: req.user._id,
    });
    res.status(201).json(incident);
  } catch (err) { next(err); }
};

exports.getIncidents = async (req, res, next) => {
  try {
    const { status, severity, search, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
        if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = { $regex: escapedSearch, $options: 'i' };
    }

    const pageNum = Math.max(parseInt(page) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit) || 10, 1), 50);

    const [items, total] = await Promise.all([
      Incident.find(filter)
        .populate('assignee createdBy', 'name email')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Incident.countDocuments(filter),
    ]);
    res.json({ items, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) { next(err); }
};

exports.getStats = async (req, res, next) => {
  try {
    const [byStatus, bySeverity] = await Promise.all([
      Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
    ]);
    res.json({ byStatus, bySeverity });
  } catch (err) { next(err); }
};

exports.getIncident = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid incident id' });
    }
    const incident = await Incident.findById(req.params.id)
      .populate('assignee createdBy', 'name email')
      .populate('comments.author', 'name')
      .populate('statusHistory.changedBy', 'name');
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json(incident);
  } catch (err) { next(err); }
};

exports.updateIncident = async (req, res, next) => {
  try {
    if (checkErrors(req, res)) return;
    const { title, description, severity, assignee } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    if (title !== undefined) incident.title = title;
    if (description !== undefined) incident.description = description;
    if (severity !== undefined) incident.severity = severity;
    if (assignee !== undefined) incident.assignee = assignee || null;
    await incident.save();
    res.json(incident);
  } catch (err) { next(err); }
};

exports.updateStatus = async (req, res, next) => {
  try {
    if (checkErrors(req, res)) return;
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    const newStatus = req.body.status;
    if (incident.status !== newStatus) {
      incident.statusHistory.push({ from: incident.status, to: newStatus, changedBy: req.user._id });
      incident.status = newStatus;
      await incident.save();
    }
    res.json(incident);
  } catch (err) { next(err); }
};

exports.addComment = async (req, res, next) => {
  try {
    if (checkErrors(req, res)) return;
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    incident.comments.push({ author: req.user._id, text: req.body.text });
    await incident.save();
    res.status(201).json(incident);
  } catch (err) { next(err); }
};

exports.deleteIncident = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid incident id' });
    }
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json({ message: 'Incident deleted' });
  } catch (err) { next(err); }
};