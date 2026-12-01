import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '../.env.local') });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('Please define MONGODB_URI in .env.local');
  process.exit(1);
}

const BusinessSettingsSchema = new mongoose.Schema({
  businessName: { type: String, default: 'Nupur Bagchi Saha (Sholapith)' },
  proprietorName: { type: String, default: 'Nupur Bagchi Saha' },
  phone: { type: String, default: '+91 9775600370' },
  address: { type: String, default: 'Kumartuli Artisan Village, Kolkata, West Bengal 700005, India' },
  email: { type: String, default: 'nupur.sholapith@gmail.com' },
}, { timestamps: true });

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  imageUrl: { type: String },
  defaultPrice: { type: Number, required: true },
}, { timestamps: true });

const InvoiceSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, unique: true },
  invoiceDate: { type: Date, default: Date.now },
  dueDate: { type: Date },
  customerName: { type: String, required: true },
  customerAddress: { type: String, required: true },
  customerPhone: { type: String },
  lineItems: [{
    productName: { type: String, required: true },
    imageUrl: { type: String },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    lineTotal: { type: Number, required: true },
  }],
  showImages: { type: Boolean, default: false },
  subtotal: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  advanceReceived: { type: Number, default: 0 },
  remainingDue: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['paid', 'partially_paid', 'unpaid'], required: true },
  notes: { type: String },
  paymentInstructions: { type: String },
  termsAndConditions: { type: String },
}, { timestamps: true });

const InvoiceCounterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

async function seed() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected!');

  const BusinessSettings = mongoose.models.BusinessSettings || mongoose.model('BusinessSettings', BusinessSettingsSchema);
  const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);
  const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', InvoiceSchema);
  const InvoiceCounter = mongoose.models.InvoiceCounter || mongoose.model('InvoiceCounter', InvoiceCounterSchema);

  // Business Settings
  await BusinessSettings.findOneAndUpdate(
    {},
    {
      businessName: 'Nupur Bagchi Saha (Sholapith)',
      proprietorName: 'Nupur Bagchi Saha',
      phone: '+91 98301 23456',
      address: '24/B Artists Lane, Kumartuli, Kolkata, West Bengal - 700005',
      email: 'nupur.sholapith@gmail.com',
    },
    { upsert: true, new: true }
  );
  console.log('Business Settings initialized.');

  // Sample Products
  const sampleProducts = [
    { name: 'Traditional Bengali Topor (Groom Sholapith Crown)', defaultPrice: 2800 },
    { name: 'Bridal Mukut (Handcrafted Shola Bride Tiara)', defaultPrice: 1950 },
    { name: 'Durga Idol Shola Chalchitra (Intricate Backdrop)', defaultPrice: 14500 },
    { name: 'Decorative Sholapith Floral Wall Hanging (Padma & Mayur)', defaultPrice: 3200 },
    { name: 'Handcrafted Shola Kadamba Flower Bouquet (Set of 6)', defaultPrice: 1200 },
  ];

  for (const p of sampleProducts) {
    await Product.findOneAndUpdate({ name: p.name }, p, { upsert: true });
  }
  console.log('Sample Products seeded.');

  // Invoice Counter
  await InvoiceCounter.findByIdAndUpdate(
    'invoiceNumber',
    { $setOnInsert: { seq: 1 } },
    { upsert: true }
  );

  // Sample Invoice
  await Invoice.findOneAndUpdate(
    { invoiceNumber: 'INV-00001' },
    {
      invoiceNumber: 'INV-00001',
      invoiceDate: new Date(),
      customerName: 'Debolina Mukherjee',
      customerAddress: 'Flat 4B, Heritage Enclave, Salt Lake Sector 2, Kolkata 700091',
      customerPhone: '+91 98310 98765',
      lineItems: [
        {
          productName: 'Traditional Bengali Topor (Groom Sholapith Crown)',
          quantity: 1,
          unitPrice: 2800,
          lineTotal: 2800,
        },
        {
          productName: 'Bridal Mukut (Handcrafted Shola Bride Tiara)',
          quantity: 1,
          unitPrice: 1950,
          lineTotal: 1950,
        },
      ],
      showImages: false,
      subtotal: 4750,
      totalAmount: 4750,
      advanceReceived: 2000,
      remainingDue: 2750,
      paymentStatus: 'partially_paid',
      notes: 'Thank you for supporting handcrafted Indian art.',
      paymentInstructions: 'UPI: nupurbagchi@okaxis / Bank: State Bank of India, A/C: 30987654321',
      termsAndConditions: 'All handicrafts are delicate and hand-made. Please handle with care.',
    },
    { upsert: true }
  );
  console.log('Sample Invoice seeded (INV-00001).');

  console.log('Database seeding complete!');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
