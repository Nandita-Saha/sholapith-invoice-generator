import InvoiceEditorPage from '@/components/invoices/InvoiceEditorPage';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditInvoice({ params }: Props) {
  const { id } = await params;
  return <InvoiceEditorPage mode="edit" invoiceId={id} />;
}
