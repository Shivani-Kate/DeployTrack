import mongoose from 'mongoose';

const deploymentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Service is required'],
    },
    environment: {
      type: String,
      enum: {
        values: ['development', 'staging', 'production'],
        message: 'Environment must be development, staging, or production',
      },
      required: [true, 'Environment is required'],
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      maxlength: [60, 'Version cannot exceed 60 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ['in_progress', 'success', 'failed', 'rolled_back'],
        message: 'Status must be in_progress, success, failed, or rolled_back',
      },
      default: 'in_progress',
    },
    deployedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    deployedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

deploymentSchema.index({ service: 1, deployedAt: -1 });
deploymentSchema.index({ deployedAt: -1 });
deploymentSchema.index({ environment: 1, status: 1, deployedAt: -1 });

const Deployment = mongoose.model('Deployment', deploymentSchema);
export default Deployment;
