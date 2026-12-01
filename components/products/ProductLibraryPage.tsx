'use client';

import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProductSchema, type ProductFormData } from '@/lib/validations';
import { Plus, Search, Pencil, Trash2, Package, X, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import Image from 'next/image';

interface Product {
  _id: string;
  name: string;
  imageUrl?: string;
  defaultPrice: number;
  createdAt: string;
}

function ProductModal({
  product,
  onClose,
  onSave,
}: {
  product?: Product;
  onClose: () => void;
  onSave: () => void;
}) {
  const [imagePreview, setImagePreview] = useState<string | null>(product?.imageUrl || null);
  const [imagePublicId, setImagePublicId] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ProductFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(ProductSchema) as any,
    defaultValues: product
      ? { name: product.name, defaultPrice: product.defaultPrice }
      : { name: '', defaultPrice: 0 },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPG, PNG and WebP allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) { toast.error('Max 5MB'); return; }

    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target?.result as string;
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: base64, folder: 'nupur-products' }),
        });
        const json = await res.json();
        if (json.success) {
          setImagePreview(json.data.url);
          setImagePublicId(json.data.publicId);
          toast.success('Image uploaded!');
        } else toast.error('Upload failed');
      } catch { toast.error('Upload failed'); }
      finally { setUploadingImage(false); }
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (data: ProductFormData) => {
    setSaving(true);
    try {
      const payload = {
        ...data,
        imageUrl: imagePreview || undefined,
        imagePublicId: imagePublicId || undefined,
      };

      const url = product ? `/api/products/${product._id}` : '/api/products';
      const method = product ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(product ? 'Product updated!' : 'Product added!');
        onSave();
        onClose();
      } else toast.error('Failed to save');
    } catch { toast.error('Something went wrong'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: '#E8E0D0' }}>
          <h3 className="font-semibold" style={{ color: '#17396B' }}>
            {product ? 'Edit Product' : 'Add Product'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit as any)} className="p-5 space-y-4">
          {/* Image */}
          <div className="flex items-center gap-4">
            {imagePreview ? (
              <div className="relative">
                <Image src={imagePreview} alt="product" width={64} height={64} className="rounded-xl object-cover border" style={{ borderColor: '#E8E0D0' }} />
                <button type="button" onClick={() => { setImagePreview(null); setImagePublicId(''); }}
                  className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="w-16 h-16 rounded-xl border-2 border-dashed flex items-center justify-center" style={{ borderColor: '#C6A15B' }}>
                <Package className="w-7 h-7" style={{ color: '#C6A15B' }} />
              </div>
            )}
            <label className="cursor-pointer">
              <span className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium" style={{ background: '#EBF0F8', color: '#17396B' }}>
                {uploadingImage ? 'Uploading...' : <><Upload className="w-4 h-4" /> Upload Image</>}
              </span>
              <input type="file" className="hidden" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={handleImageUpload} disabled={uploadingImage} />
            </label>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Product Name *</label>
            <input
              {...register('name')}
              placeholder="e.g. Sholapith Flower Crown"
              className="mt-1 w-full px-3 py-2 rounded-xl border text-sm focus:outline-none"
              style={{ borderColor: errors.name ? '#dc2626' : '#E8E0D0' }}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Default Price (₹) *</label>
            <input
              type="number"
              min={0}
              step="0.01"
              {...register('defaultPrice', { valueAsNumber: true })}
              placeholder="0.00"
              className="mt-1 w-full px-3 py-2 rounded-xl border text-sm focus:outline-none"
              style={{ borderColor: errors.defaultPrice ? '#dc2626' : '#E8E0D0' }}
            />
            {errors.defaultPrice && <p className="text-xs text-red-500 mt-1">{errors.defaultPrice.message}</p>}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl text-white font-semibold text-sm transition hover:opacity-90 disabled:opacity-60"
            style={{ background: '#17396B' }}
          >
            {saving ? 'Saving...' : (product ? 'Update Product' : 'Add Product')}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ProductLibraryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/products?search=${encodeURIComponent(search)}`);
    const json = await res.json();
    if (json.success) setProducts(json.data);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 350);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        toast.success('Product deleted');
        setProducts(prev => prev.filter(p => p._id !== id));
        setDeleteId(null);
      } else toast.error('Failed to delete');
    } catch { toast.error('Something went wrong'); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold" style={{ color: '#17396B' }}>Product Library</h2>
        <button
          onClick={() => { setEditProduct(undefined); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold hover:opacity-90"
          style={{ background: '#17396B' }}
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search products..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none bg-white"
          style={{ borderColor: '#E8E0D0' }}
        />
      </div>

      {/* Products grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: '#17396B', borderTopColor: 'transparent' }} />
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <Package className="w-14 h-14 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No products yet</p>
          <p className="text-sm">Add your first product to the library</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => (
            <div
              key={product._id}
              className="bg-white rounded-2xl shadow-sm border overflow-hidden hover:shadow-md transition"
              style={{ borderColor: '#E8E0D0' }}
            >
              {product.imageUrl ? (
                <div className="relative h-36 bg-gray-100">
                  <Image src={product.imageUrl} alt={product.name} fill className="object-cover" />
                </div>
              ) : (
                <div className="h-36 flex items-center justify-center" style={{ background: '#F8F4EB' }}>
                  <Package className="w-10 h-10" style={{ color: '#C6A15B' }} />
                </div>
              )}
              <div className="p-4">
                <p className="font-medium text-gray-800 truncate">{product.name}</p>
                <p className="text-lg font-bold mt-1" style={{ color: '#17396B' }}>
                  ₹{product.defaultPrice.toFixed(2)}
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => { setEditProduct(product); setShowModal(true); }}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium border transition hover:bg-gray-50"
                    style={{ borderColor: '#E8E0D0', color: '#17396B' }}
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                  <button
                    onClick={() => setDeleteId(product._id)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium border transition hover:bg-red-50"
                    style={{ borderColor: '#E8E0D0', color: '#dc2626' }}
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <ProductModal
          product={editProduct}
          onClose={() => setShowModal(false)}
          onSave={fetchProducts}
        />
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-lg mb-2">Delete Product?</h3>
            <p className="text-sm text-gray-500 mb-6">This will remove the product from the library. Existing invoices won&apos;t be affected.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2.5 rounded-xl border text-sm font-medium" style={{ borderColor: '#E8E0D0' }}>Cancel</button>
              <button onClick={() => handleDelete(deleteId)} className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
