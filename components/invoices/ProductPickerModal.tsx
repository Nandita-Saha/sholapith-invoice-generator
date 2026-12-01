'use client';

import { useEffect, useState } from 'react';
import { X, Search, Package } from 'lucide-react';
import Image from 'next/image';

interface Product {
  _id: string;
  name: string;
  imageUrl?: string;
  defaultPrice: number;
}

interface Props {
  onSelect: (product: { name: string; imageUrl?: string; defaultPrice: number }) => void;
  onClose: () => void;
}

export default function ProductPickerModal({ onSelect, onClose }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetch(`/api/products?search=${encodeURIComponent(search)}`)
        .then(r => r.json())
        .then(json => {
          if (json.success) setProducts(json.data);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: '#E8E0D0' }}>
          <h3 className="font-semibold" style={{ color: '#17396B' }}>Select from Product Library</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-4 border-b" style={{ borderColor: '#E8E0D0' }}>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border" style={{ borderColor: '#E8E0D0' }}>
            <Search className="w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search products..."
              className="flex-1 text-sm outline-none"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: '#17396B', borderTopColor: 'transparent' }} />
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No products found</p>
            </div>
          ) : (
            products.map(product => (
              <button
                key={product._id}
                type="button"
                onClick={() => onSelect(product)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gray-50 transition text-left"
              >
                {product.imageUrl ? (
                  <Image src={product.imageUrl} alt={product.name} width={40} height={40} className="rounded-lg object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: '#EBF0F8' }}>
                    <Package className="w-5 h-5" style={{ color: '#17396B' }} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{product.name}</p>
                  <p className="text-xs text-gray-400">₹{product.defaultPrice.toFixed(2)}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
