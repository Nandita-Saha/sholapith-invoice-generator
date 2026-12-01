import InvoiceViewPage from '@/components/invoices/InvoiceViewPage';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ViewInvoice({ params }: Props) {
  const { id } = await params;
  return <InvoiceViewPage invoiceId={id} />;
}
