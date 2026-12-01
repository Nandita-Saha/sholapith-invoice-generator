import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBusinessSettings extends Document {
  businessName: string;
  proprietorName: string;
  phone: string;
  address: string;
  logoUrl?: string;
  logoPublicId?: string;
  email?: string;
  updatedAt: Date;
}

const BusinessSettingsSchema = new Schema<IBusinessSettings>(
  {
    businessName: { type: String, required: true, default: 'Nupur Bagchi Saha (Sholapith)' },
    proprietorName: { type: String, required: true, default: '' },
    phone: { type: String, required: true, default: '' },
    address: { type: String, required: true, default: '' },
    logoUrl: { type: String },
    logoPublicId: { type: String },
    email: { type: String },
  },
  { timestamps: true }
);

const BusinessSettings: Model<IBusinessSettings> =
  mongoose.models.BusinessSettings ||
  mongoose.model<IBusinessSettings>('BusinessSettings', BusinessSettingsSchema);

export default BusinessSettings;
