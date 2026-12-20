import Service from '../models/Service.js';
import Deployment from '../models/Deployment.js';
import Incident from '../models/Incident.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex } from '../utils/sanitize.js';

export const getServices = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.q) {
    const safePattern = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: safePattern }, { description: safePattern }];
  }

  const services = await Service.find(filter)
    .populate('owner', 'name email')
    .sort({ name: 1 });

  res.status(200).json({
    success: true,
    data: services,
  });
});

export const createService = asyncHandler(async (req, res) => {
  const { name, description, repoUrl, isActive } = req.body;

  const service = await Service.create({
    name,
    description,
    repoUrl,
    isActive,
    owner: req.user._id,
  });

  await service.populate('owner', 'name email');

  res.status(201).json({
    success: true,
    data: service,
    message: 'Service created successfully',
  });
});

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate('owner', 'name email');
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  res.status(200).json({
    success: true,
    data: service,
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const { name, description, repoUrl, isActive } = req.body;
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  if (name !== undefined) service.name = name;
  if (description !== undefined) service.description = description;
  if (repoUrl !== undefined) service.repoUrl = repoUrl;
  if (isActive !== undefined) service.isActive = isActive;

  await service.save();
  await service.populate('owner', 'name email');

  res.status(200).json({
    success: true,
    data: service,
    message: 'Service updated successfully',
  });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new ApiError(404, 'Service not found');
  }

  const [deploymentCount, openIncidentCount] = await Promise.all([
    Deployment.countDocuments({ service: service._id }),
    Incident.countDocuments({ service: service._id, status: { $ne: 'resolved' } }),
  ]);

  if (deploymentCount > 0 || openIncidentCount > 0) {
    throw new ApiError(
      400,
      'Cannot delete service with existing deployments or open incidents'
    );
  }

  await service.deleteOne();

  res.status(200).json({
    success: true,
    data: null,
    message: 'Service deleted successfully',
  });
});
