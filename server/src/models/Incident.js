import mongoose from 'mongoose';

const incidentUpdateSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, 'Update message is required'],
      trim: true,
      maxlength: [1000, 'Update message cannot exceed 1000 characters'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Service is required'],
    },
    severity: {
      type: String,
      enum: {
        values: ['P1', 'P2', 'P3', 'P4'],
        message: 'Severity must be P1, P2, P3, or P4',
      },
      required: [true, 'Severity is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['open', 'investigating', 'resolved'],
        message: 'Status must be open, investigating, or resolved',
      },
      default: 'open',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    updates: [incidentUpdateSchema],
  },
  { timestamps: true }
);

incidentSchema.index({ service: 1, status: 1, createdAt: -1 });
incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ createdAt: -1 });

// Automatically maintain resolvedAt whenever incident transitions to/from resolved
incidentSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    if (this.status === 'resolved') {
      if (!this.resolvedAt) {
        this.resolvedAt = new Date();
      }
    } else {
      this.resolvedAt = null;
    }
  }
  next();
});

const Incident = mongoose.model('Incident', incidentSchema);
export default Incident;
