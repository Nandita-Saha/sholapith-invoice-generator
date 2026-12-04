import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILineItem {
  productName: string;
  imageUrl?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface IInvoice extends Document {
  invoiceNumber: string;
  invoiceDate: Date;
  dueDate?: Date;
  customerName: string;
  customerAddress: string;
  customerPhone?: string;
  lineItems: ILineItem[];
  showImages: boolean;
  subtotal: number;
  totalAmount: number;
  advanceReceived: number;
  remainingDue: number;
  paymentStatus: 'paid' | 'partially_paid' | 'unpaid';
  notes?: string;
  paymentInstructions?: string;
  termsAndConditions?: string;
  isCancelled?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LineItemSchema = new Schema<ILineItem>({
  productName: { type: String, required: true },
  imageUrl: { type: String },
  quantity: { type: Number, required: true, min: 0.01 },
  unitPrice: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
});

const InvoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    invoiceDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date },
    customerName: { type: String, required: true, trim: true },
    customerAddress: { type: String, required: true },
    customerPhone: { type: String },
    lineItems: { type: [LineItemSchema], required: true, validate: [(v: ILineItem[]) => v.length > 0, 'At least one item required'] },
    showImages: { type: Boolean, default: false },
    subtotal: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    advanceReceived: { type: Number, required: true, min: 0, default: 0 },
    remainingDue: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['paid', 'partially_paid', 'unpaid'],
      required: true,
    },
    notes: { type: String },
    paymentInstructions: { type: String },
    termsAndConditions: { type: String },
    isCancelled: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

InvoiceSchema.index({ customerName: 'text', invoiceNumber: 'text' });
InvoiceSchema.index({ invoiceDate: -1 });
InvoiceSchema.index({ paymentStatus: 1 });

const Invoice: Model<IInvoice> =
  mongoose.models.Invoice || mongoose.model<IInvoice>('Invoice', InvoiceSchema);

export default Invoice;
