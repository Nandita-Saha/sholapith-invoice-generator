import { z } from 'zod';

// Phone validator accepting Indian (+91 or 10-digit starting with 6-9) and US (+1 or 10-digit)
export function isValidIndiaOrUSPhone(val: string): boolean {
  if (!val || !val.trim()) return true; // Optional field
  const cleaned = val.replace(/[\s\-\(\)\.]/g, ''); // Remove spaces, dashes, parens, dots

  // Indian numbers:
  // 10 digits: [6-9]\d{9} (e.g. 9876543562)
  // With 0 prefix: 0[6-9]\d{9}
  // With 91 prefix: 91[6-9]\d{9}
  // With +91 prefix: +91[6-9]\d{9}
  const indianRegex = /^(\+91|91|0)?[6-9]\d{9}$/;

  // US numbers:
  // 10 digits: [2-9]\d{9}
  // With 1 prefix: 1[2-9]\d{9}
  // With +1 prefix: +1[2-9]\d{9}
  const usRegex = /^(\+1|1)?[2-9]\d{2}[2-9]\d{6}$/;

  return indianRegex.test(cleaned) || usRegex.test(cleaned);
}

export const BusinessSettingsSchema = z.object({
  businessName: z.string().min(1, 'Business name is required').max(100),
  proprietorName: z.string().min(1, 'Proprietor name is required').max(100),
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .refine(
      isValidIndiaOrUSPhone,
      'Enter a valid Indian (10-digit / +91) or US (+1) phone number'
    ),
  address: z.string().min(1, 'Address is required').max(500),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  logoUrl: z.string().optional(),
});

export const ProductSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(200),
  defaultPrice: z.number().min(0, 'Price must be non-negative'),
  imageUrl: z.string().optional(),
  imagePublicId: z.string().optional(),
});

export const LineItemSchema = z.object({
  productName: z.string().min(1, 'Product name is required'),
  imageUrl: z.string().optional(),
  hasImage: z.boolean().optional().default(false),
  quantity: z.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').default(1),
  unitPrice: z.number().min(0, 'Price must be non-negative'),
  lineTotal: z.number().min(0),
});

export const InvoiceSchema = z.object({
  invoiceDate: z.string().min(1, 'Invoice date is required'),
  dueDate: z.string().optional(),
  customerName: z.string().min(1, 'Customer name is required').max(200),
  customerAddress: z.string().min(1, 'Customer address is required').max(500),
  customerPhone: z
    .string()
    .optional()
    .refine(
      (val) => !val || isValidIndiaOrUSPhone(val),
      'Enter a valid Indian (10-digit / +91) or US (+1) phone number'
    ),
  lineItems: z.array(LineItemSchema).min(1, 'At least one product is required'),
  showImages: z.boolean().default(true),
  advanceReceived: z.number().min(0).default(0),
  notes: z.string().optional(),
  paymentInstructions: z.string().optional(),
  termsAndConditions: z.string().optional(),
  isCancelled: z.boolean().optional(),
});

export const PaymentSchema = z.object({
  invoiceId: z.string().min(1, 'Invoice ID is required'),
  amount: z.number().positive('Payment amount must be greater than zero'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  paymentMethod: z.enum(['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque', 'Other']).default('UPI'),
  reference: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
});

export type BusinessSettingsFormData = z.infer<typeof BusinessSettingsSchema>;
export type ProductFormData = z.infer<typeof ProductSchema>;
export type InvoiceFormData = z.infer<typeof InvoiceSchema>;
export type LineItemFormData = z.infer<typeof LineItemSchema>;
export type PaymentFormData = z.infer<typeof PaymentSchema>;
