import mongoose, { Schema, Model } from 'mongoose';

export interface IInvoiceCounter {
  _id: string;
  seq: number;
}

const InvoiceCounterSchema = new Schema<IInvoiceCounter>({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const InvoiceCounter: Model<any> =
  mongoose.models.InvoiceCounter ||
  mongoose.model('InvoiceCounter', InvoiceCounterSchema);

export async function getNextInvoiceNumber(): Promise<string> {
  const counter = await InvoiceCounter.findByIdAndUpdate(
    'invoiceNumber',
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  const num = counter.seq;
  return `INV-${String(num).padStart(5, '0')}`;
}

export default InvoiceCounter;
