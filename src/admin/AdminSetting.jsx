import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axiosConfig';
import { Settings, Save, Loader2, ImagePlus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminSettings = () => {
  const queryClient = useQueryClient();
  const [insideDhaka, setInsideDhaka] = useState('');
  const [outsideDhaka, setOutsideDhaka] = useState('');
  const [brandImage, setBrandImage] = useState(null);
  const [brandName, setBrandName] = useState('');

  // ডাটাবেস থেকে বর্তমান ডেলিভারি চার্জ ফেচ করা
  const { data, isLoading } = useQuery({
    queryKey: ['delivery-settings'],
    queryFn: async () => {
      const res = await api.get('/settings/delivery');
      return res.data.data;
    }
  });

  const { data: brandImages = [], isLoading: areBrandImagesLoading } = useQuery({
    queryKey: ['brand-images'],
    queryFn: async () => {
      const res = await api.get('/settings/brands');
      return res.data.data || [];
    }
  });

  const { data: productBrands = [], isLoading: areProductBrandsLoading } = useQuery({
    queryKey: ['product-brands'],
    queryFn: async () => {
      const res = await api.get('/products/brands');
      return [...new Set(
        (Array.isArray(res.data) ? res.data : [])
          .filter((brand) => typeof brand === 'string' && brand.trim())
          .map((brand) => brand.trim())
      )];
    }
  });

  // নতুন ডাটা সেভ করার মিউটেশন
  const mutation = useMutation({
    mutationFn: async (updatedData) => {
      const res = await api.put('/settings/delivery', updatedData);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['delivery-settings']);
      toast.success('Delivery charge updated successfully! 🚀', {
        style: { border: '1px solid #67e8f9', color: '#0891b2' },
        iconTheme: { primary: '#06b6d4', secondary: '#fff' }
      });
    },
    onError: () => {
      toast.error('Failed to update settings');
    }
  });

  const uploadBrandImage = useMutation({
    mutationFn: async ({ image, selectedBrand }) => {
      const formData = new FormData();
      formData.append('image', image);
      formData.append('brandName', selectedBrand);
      const res = await api.post('/settings/brands', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data;
    },
    onSuccess: () => {
      setBrandImage(null);
      setBrandName('');
      queryClient.invalidateQueries({ queryKey: ['brand-images'] });
      toast.success('Brand image uploaded successfully!');
    },
    onError: () => toast.error('Failed to upload brand image')
  });

  const updateBrandImage = useMutation({
    mutationFn: async ({ imageId, selectedBrand }) => {
      const res = await api.put(`/settings/brands/${imageId}`, { brandName: selectedBrand });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brand-images'] });
      toast.success('Brand linked to product category!');
    },
    onError: () => toast.error('Failed to link brand image')
  });

  const deleteBrandImage = useMutation({
    mutationFn: async (imageId) => api.delete(`/settings/brands/${imageId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brand-images'] });
      toast.success('Brand image deleted successfully!');
    },
    onError: () => toast.error('Failed to delete brand image')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const updatedInsideDhaka = insideDhaka || data?.insideDhaka;
    const updatedOutsideDhaka = outsideDhaka || data?.outsideDhaka;
    if (updatedInsideDhaka === undefined || updatedOutsideDhaka === undefined) {
      return toast.error('Fields cannot be empty');
    }
    mutation.mutate({
      insideDhaka: Number(updatedInsideDhaka),
      outsideDhaka: Number(updatedOutsideDhaka)
    });
  };

  if (isLoading) {
    return <div className="flex h-[60vh] justify-center items-center"><Loader2 className="w-10 h-10 text-cyan-600 animate-spin" /></div>;
  }

  return (
    <div className="mx-auto mt-6 max-w-4xl space-y-6">
      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 bg-gray-50/50 p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <Settings className="h-5 w-5 text-cyan-600" /> Delivery Settings
          </h2>
          <p className="mt-1 text-sm text-gray-500">Manage delivery charges for inside and outside Dhaka.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-bold text-gray-700">Inside Dhaka (৳)</label>
              <input
                type="number"
                value={insideDhaka || data?.insideDhaka || ''}
                onChange={(e) => setInsideDhaka(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-cyan-600"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-bold text-gray-700">Outside Dhaka (৳)</label>
              <input
                type="number"
                value={outsideDhaka || data?.outsideDhaka || ''}
                onChange={(e) => setOutsideDhaka(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-cyan-600"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 py-3.5 font-bold uppercase tracking-wider text-white shadow-lg shadow-cyan-600/30 transition hover:bg-cyan-700 disabled:opacity-50"
          >
            {mutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            Save Changes
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 bg-gray-50/50 p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
            <ImagePlus className="h-5 w-5 text-cyan-600" /> Homepage Brand Images
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Upload images to Cloudinary. Only images added here appear in the homepage carousel.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (brandImage && brandName) {
              uploadBrandImage.mutate({ image: brandImage, selectedBrand: brandName });
            }
          }}
          className="flex flex-col gap-3 p-6 lg:flex-row"
        >
          <select
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            required
            disabled={areProductBrandsLoading || productBrands.length === 0}
            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm"
          >
            <option value="" disabled>
              {areProductBrandsLoading ? 'Loading product brands...' : 'Select product brand'}
            </option>
            {productBrands.map((brand) => (
              <option key={brand} value={brand}>{brand}</option>
            ))}
          </select>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setBrandImage(e.target.files?.[0] || null)}
            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm"
          />
          <button
            type="submit"
            disabled={!brandImage || !brandName || uploadBrandImage.isPending || productBrands.length === 0}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-bold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploadBrandImage.isPending
              ? <Loader2 className="h-5 w-5 animate-spin" />
              : <ImagePlus className="h-5 w-5" />}
            Upload image
          </button>
        </form>

        {!areProductBrandsLoading && productBrands.length === 0 && (
          <p className="border-t border-gray-100 px-6 pt-5 text-sm text-amber-700">
            Add products with a brand name before uploading a linked brand logo.
          </p>
        )}

        {areBrandImagesLoading ? (
          <div className="flex justify-center border-t border-gray-100 p-8">
            <Loader2 className="h-7 w-7 animate-spin text-cyan-600" />
          </div>
        ) : brandImages.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 border-t border-gray-100 p-6 sm:grid-cols-3 lg:grid-cols-4">
            {brandImages.map((image) => (
              <div key={image._id} className="group relative flex min-w-0 flex-col gap-2 rounded-xl border border-gray-100 bg-white p-3">
                <div className="flex h-16 items-center justify-center">
                  <img src={image.url} alt={`${image.brandName || 'Unlinked'} brand logo`} className="h-full w-full object-contain" />
                </div>
                <select
                  aria-label="Link logo to product brand"
                  value={image.brandName || ''}
                  onChange={(e) => updateBrandImage.mutate({ imageId: image._id, selectedBrand: e.target.value })}
                  disabled={areProductBrandsLoading || updateBrandImage.isPending || productBrands.length === 0}
                  className="w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs"
                >
                  <option value="" disabled>Select brand</option>
                  {productBrands.map((brand) => (
                    <option key={brand} value={brand}>{brand}</option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label="Delete brand image"
                  onClick={() => deleteBrandImage.mutate(image._id)}
                  disabled={deleteBrandImage.isPending}
                  className="absolute right-2 top-2 rounded-lg bg-white/90 p-2 text-red-600 shadow transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="border-t border-gray-100 p-6 text-center text-sm text-gray-500">
            No brand images yet. Upload an image to show it on the homepage.
          </p>
        )}
      </section>
    </div>
  );
};

export default AdminSettings;