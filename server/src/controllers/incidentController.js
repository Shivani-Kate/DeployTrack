import Incident from '../models/Incident.js';
import Service from '../models/Service.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

export const getIncidents = asyncHandler(async (req, res) => {
  const { service, severity, status } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const filter = {};
  if (service) filter.service = service;
  if (severity) filter.severity = severity;
  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate('service', 'name')
      .populate('reportedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    },
  });
});

export const createIncident = asyncHandler(async (req, res) => {
  const { title, description, service, severity, status } = req.body;

  const serviceExists = await Service.findById(service);
  if (!serviceExists) {
    throw new ApiError(404, 'Referenced service not found');
  }

  const incident = await Incident.create({
    title,
    description,
    service,
    severity,
    status: status || 'open',
    reportedBy: req.user._id,
  });

  await incident.populate([
    { path: 'service', select: 'name' },
    { path: 'reportedBy', select: 'name email' },
  ]);

  res.status(201).json({
    success: true,
    data: incident,
    message: 'Incident reported successfully',
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('service', 'name')
    .populate('reportedBy', 'name email')
    .populate('updates.author', 'name email');

  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  res.status(200).json({
    success: true,
    data: incident,
  });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const { title, description, severity, status } = req.body;
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  if (title !== undefined) incident.title = title;
  if (description !== undefined) incident.description = description;
  if (severity !== undefined) incident.severity = severity;
  if (status !== undefined) incident.status = status;

  await incident.save();
  await incident.populate([
    { path: 'service', select: 'name' },
    { path: 'reportedBy', select: 'name email' },
    { path: 'updates.author', select: 'name email' },
  ]);

  res.status(200).json({
    success: true,
    data: incident,
    message: 'Incident updated successfully',
  });
});

export const addIncidentUpdate = asyncHandler(async (req, res) => {
  const { message } = req.body;
  const incident = await Incident.findById(req.params.id);

  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  incident.updates.push({
    message,
    author: req.user._id,
    createdAt: new Date(),
  });

  await incident.save();
  await incident.populate([
    { path: 'service', select: 'name' },
    { path: 'reportedBy', select: 'name email' },
    { path: 'updates.author', select: 'name email' },
  ]);

  res.status(201).json({
    success: true,
    data: incident,
    message: 'Timeline update added',
  });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  await incident.deleteOne();

  res.status(200).json({
    success: true,
    data: null,
    message: 'Incident deleted successfully',
  });
});
