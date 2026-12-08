import mongoose from 'mongoose';

const agentLogSchema = new mongoose.Schema(
  {
    agent: { type: String, required: true, trim: true },
    action: { type: String, required: true, trim: true },
    reasoning: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now },
    prevHash: { type: String, required: true },
    hash: { type: String, required: true, unique: true },
  },
  { timestamps: false }
);

agentLogSchema.index({ timestamp: -1 });
agentLogSchema.index({ agent: 1, timestamp: -1 });

export const AgentLog = mongoose.model('AgentLog', agentLogSchema);
