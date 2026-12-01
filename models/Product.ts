import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  imageUrl?: string;
  imagePublicId?: string;
  defaultPrice: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    imageUrl: { type: String },
    imagePublicId: { type: String },
    defaultPrice: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true }
);

ProductSchema.index({ name: 'text' });

const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);

export default Product;
