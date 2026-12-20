import Deployment from '../models/Deployment.js';
import Service from '../models/Service.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

export const getDeployments = asyncHandler(async (req, res) => {
  const { service, environment, status } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const filter = {};
  if (service) filter.service = service;
  if (environment) filter.environment = environment;
  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Deployment.find(filter)
      .populate('service', 'name')
      .populate('deployedBy', 'name email')
      .sort({ deployedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Deployment.countDocuments(filter),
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

export const createDeployment = asyncHandler(async (req, res) => {
  const { service, environment, version, status, notes, deployedAt } = req.body;

  const serviceExists = await Service.findById(service);
  if (!serviceExists) {
    throw new ApiError(404, 'Referenced service not found');
  }

  const deployment = await Deployment.create({
    service,
    environment,
    version,
    status: status || 'in_progress',
    notes,
    deployedAt: deployedAt || Date.now(),
    deployedBy: req.user._id,
  });

  await deployment.populate([
    { path: 'service', select: 'name' },
    { path: 'deployedBy', select: 'name email' },
  ]);

  res.status(201).json({
    success: true,
    data: deployment,
    message: 'Deployment logged successfully',
  });
});

export const getDeploymentById = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findById(req.params.id)
    .populate('service', 'name')
    .populate('deployedBy', 'name email');

  if (!deployment) {
    throw new ApiError(404, 'Deployment not found');
  }

  res.status(200).json({
    success: true,
    data: deployment,
  });
});

export const updateDeploymentStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  const deployment = await Deployment.findById(req.params.id);

  if (!deployment) {
    throw new ApiError(404, 'Deployment not found');
  }

  deployment.status = status;
  if (notes !== undefined) {
    deployment.notes = notes;
  }

  await deployment.save();
  await deployment.populate([
    { path: 'service', select: 'name' },
    { path: 'deployedBy', select: 'name email' },
  ]);

  res.status(200).json({
    success: true,
    data: deployment,
    message: 'Deployment status updated',
  });
});

export const deleteDeployment = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findById(req.params.id);
  if (!deployment) {
    throw new ApiError(404, 'Deployment not found');
  }

  await deployment.deleteOne();

  res.status(200).json({
    success: true,
    data: null,
    message: 'Deployment deleted successfully',
  });
});
