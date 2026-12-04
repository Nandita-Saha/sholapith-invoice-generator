import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJsonFile<T>(filename: string, defaultValue: T): Promise<T> {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(content) as T;
  } catch {
    return defaultValue;
  }
}

async function writeJsonFile<T>(filename: string, data: T): Promise<void> {
  await ensureDataDir();
  const filePath = path.join(DATA_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function getNextLocalInvoiceNumber(): Promise<string> {
  const counter = await readJsonFile<{ seq: number }>('counter.json', { seq: 0 });
  counter.seq += 1;
  await writeJsonFile('counter.json', counter);
  return `INV-${String(counter.seq).padStart(5, '0')}`;
}

export interface LocalInvoice {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  customerName: string;
  customerAddress: string;
  customerPhone?: string;
  lineItems: Array<{
    productName: string;
    imageUrl?: string;
    hasImage?: boolean;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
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
  createdAt: string;
  updatedAt: string;
}

export interface LocalPayment {
  _id: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card' | 'Cheque' | 'Other';
  reference?: string;
  notes?: string;
  isInitialAdvance: boolean;
  isCancelled: boolean;
  createdAt: string;
}

export async function getLocalPayments(invoiceId?: string): Promise<LocalPayment[]> {
  const payments = await readJsonFile<LocalPayment[]>('payments.json', []);
  const active = payments.filter((p) => !p.isCancelled);
  if (invoiceId) {
    return active.filter((p) => p.invoiceId === invoiceId);
  }
  return active;
}

export async function saveLocalPayment(
  data: Omit<LocalPayment, '_id' | 'createdAt'>
): Promise<LocalPayment> {
  const payments = await readJsonFile<LocalPayment[]>('payments.json', []);
  const newPayment: LocalPayment = {
    ...data,
    _id: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  payments.unshift(newPayment);
  await writeJsonFile('payments.json', payments);
  return newPayment;
}

export async function getLocalInvoices(params?: {
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<LocalInvoice[]> {
  const invoices = await readJsonFile<LocalInvoice[]>('invoices.json', []);
  let filtered = [...invoices];

  if (params?.search) {
    const q = params.search.toLowerCase();
    filtered = filtered.filter(
      (inv) =>
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q)
    );
  }

  if (params?.status) {
    filtered = filtered.filter((inv) => inv.paymentStatus === params.status);
  }

  if (params?.dateFrom) {
    const from = new Date(params.dateFrom).getTime();
    filtered = filtered.filter((inv) => new Date(inv.invoiceDate).getTime() >= from);
  }

  if (params?.dateTo) {
    const to = new Date(params.dateTo).getTime();
    filtered = filtered.filter((inv) => new Date(inv.invoiceDate).getTime() <= to);
  }

  // Sort newest first
  filtered.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return filtered;
}

export async function getLocalInvoiceById(id: string): Promise<LocalInvoice | null> {
  const invoices = await readJsonFile<LocalInvoice[]>('invoices.json', []);
  return invoices.find((inv) => inv._id === id || inv.invoiceNumber === id) || null;
}

export async function saveLocalInvoice(
  data: Omit<LocalInvoice, '_id' | 'invoiceNumber' | 'createdAt' | 'updatedAt'>
): Promise<LocalInvoice> {
  const invoices = await readJsonFile<LocalInvoice[]>('invoices.json', []);
  const invoiceNumber = await getNextLocalInvoiceNumber();
  const now = new Date().toISOString();

  const newInvoice: LocalInvoice = {
    ...data,
    _id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    invoiceNumber,
    createdAt: now,
    updatedAt: now,
  };

  invoices.unshift(newInvoice);
  await writeJsonFile('invoices.json', invoices);
  return newInvoice;
}

export async function updateLocalInvoice(
  id: string,
  data: Partial<LocalInvoice>
): Promise<LocalInvoice | null> {
  const invoices = await readJsonFile<LocalInvoice[]>('invoices.json', []);
  const idx = invoices.findIndex((inv) => inv._id === id);
  if (idx === -1) return null;

  invoices[idx] = {
    ...invoices[idx],
    ...data,
    updatedAt: new Date().toISOString(),
  };

  await writeJsonFile('invoices.json', invoices);
  return invoices[idx];
}

export async function deleteLocalInvoice(id: string): Promise<boolean> {
  const invoices = await readJsonFile<LocalInvoice[]>('invoices.json', []);
  const filtered = invoices.filter((inv) => inv._id !== id);
  if (filtered.length === invoices.length) return false;

  await writeJsonFile('invoices.json', filtered);
  return true;
}

// Local Settings Store
export interface LocalSettings {
  businessName: string;
  proprietorName: string;
  phone: string;
  address: string;
  logoUrl?: string;
  email?: string;
}

export async function getLocalSettings(): Promise<LocalSettings> {
  return readJsonFile<LocalSettings>('settings.json', {
    businessName: 'Nupur Bagchi Saha (Sholapith)',
    proprietorName: 'Nupur Bagchi Saha',
    phone: '+91 9775600370',
    address: 'Kolkata, West Bengal – 700059, India',
    email: 'nupur.sholapith@gmail.com',
  });
}

export async function saveLocalSettings(data: Partial<LocalSettings>): Promise<LocalSettings> {
  const current = await getLocalSettings();
  const updated = { ...current, ...data };
  await writeJsonFile('settings.json', updated);
  return updated;
}
