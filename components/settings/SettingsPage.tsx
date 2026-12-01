'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BusinessSettingsSchema, type BusinessSettingsFormData } from '@/lib/validations';
import { Save, Upload, Trash2, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Image from 'next/image';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BusinessSettingsFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(BusinessSettingsSchema) as any,
  });

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          reset(json.data);
          if (json.data.logoUrl) setLogoPreview(json.data.logoUrl);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [reset]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPG, PNG and WebP images allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }

    setUploadingLogo(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target?.result as string;
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: base64, folder: 'nupur-logo' }),
        });
        const json = await res.json();
        if (json.success) {
          setLogoPreview(json.data.url);
          toast.success('Logo uploaded!');
        } else {
          toast.error('Upload failed');
        }
      } catch {
        toast.error('Upload failed');
      } finally {
        setUploadingLogo(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (data: BusinessSettingsFormData) => {
    setSaving(true);
    try {
      const payload = { ...data, logoUrl: logoPreview || undefined };
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Settings saved successfully!');
      } else {
        toast.error('Failed to save settings');
      }
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: '#17396B', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden" style={{ borderColor: '#E8E0D0' }}>
        {/* Header */}
        <div className="p-6 border-b" style={{ borderColor: '#E8E0D0', background: '#F8F4EB' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#17396B' }}>
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold" style={{ color: '#17396B' }}>Business Settings</h2>
              <p className="text-xs text-gray-500">These details appear on every invoice</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit as any)} className="p-6 space-y-5">
          {/* Logo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Business Logo (Optional)</label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <div className="relative">
                  <Image src={logoPreview} alt="Logo" width={80} height={80} className="rounded-xl object-contain border" style={{ borderColor: '#E8E0D0' }} />
                  <button
                    type="button"
                    onClick={() => setLogoPreview(null)}
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-20 h-20 rounded-xl border-2 border-dashed flex items-center justify-center" style={{ borderColor: '#C6A15B' }}>
                  <Image src="/logo.png" alt="Logo" width={80} height={80} className="rounded-xl object-contain" />
                </div>
              )}
              <div>
                <label className="cursor-pointer">
                  <span
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition"
                    style={{ background: '#EBF0F8', color: '#17396B' }}
                  >
                    {uploadingLogo ? 'Uploading...' : <><Upload className="w-4 h-4" /> Upload Logo</>}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                  />
                </label>
                <p className="text-xs text-gray-400 mt-1">JPG, PNG, WebP — max 5MB</p>
              </div>
            </div>
          </div>

          {/* Fields */}
          {[
            { name: 'businessName' as const, label: 'Business Name', placeholder: 'Nupur Bagchi Saha (Sholapith)' },
            { name: 'proprietorName' as const, label: 'Proprietor Name', placeholder: 'Your name' },
            { name: 'phone' as const, label: 'Phone Number', placeholder: '+91 XXXXX XXXXX' },
            { name: 'email' as const, label: 'Email Address (Optional)', placeholder: 'your@email.com' },
          ].map(({ name, label, placeholder }) => (
            <div key={name}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input
                {...register(name)}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition"
                style={{
                  borderColor: errors[name] ? '#dc2626' : '#E8E0D0',
                  background: '#FAFAFA',
                }}
              />
              {errors[name] && (
                <p className="text-xs text-red-500 mt-1">{errors[name]?.message}</p>
              )}
            </div>
          ))}

          {/* Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Business Address</label>
            <textarea
              {...register('address')}
              rows={3}
              placeholder="Your complete business address"
              className="w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition resize-none"
              style={{ borderColor: errors.address ? '#dc2626' : '#E8E0D0', background: '#FAFAFA' }}
            />
            {errors.address && (
              <p className="text-xs text-red-500 mt-1">{errors.address.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white font-semibold transition-all hover:opacity-90 disabled:opacity-60"
            style={{ background: '#17396B' }}
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <><Save className="w-4 h-4" /> Save Settings</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
