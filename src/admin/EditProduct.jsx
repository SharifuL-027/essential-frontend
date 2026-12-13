import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axiosConfig';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { Upload, X, Loader2, ArrowLeft, Save, Plus, Palette } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';

const PRESET_COLORS = [
  { name: 'Black', hex: '#111827' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Silver', hex: '#CBD5E1' },
  { name: 'Gray', hex: '#6B7280' },
  { name: 'Gold', hex: '#EAB308' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Red', hex: '#DC2626' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Pink', hex: '#EC4899' },
];

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    oldPrice: '',
    stock: '',
    category: '',
    brand: '',
  });

  // কালার ভ্যারিয়েন্ট স্টেটস
  const [colors, setColors] = useState([]);
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#000000');

  const [imageFiles, setImageFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  // ক্যাটাগরি ফেচ করা
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories');
      return res.data;
    }
  });

  // নির্দিষ্ট প্রোডাক্টের ডেটা ফেচ করা
  const { data: productData, isLoading: isProductLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const res = await api.get(`/products/${id}`);
      return res.data.product || res.data;
    }
  });

  // প্রোডাক্টের ডেটা ফেচ হলে ফর্ম ও কালার ফিল-আপ করা
  useEffect(() => {
    if (productData) {
      setFormData({
        name: productData.name || '',
        description: productData.description || '',
        price: productData.price || '',
        oldPrice: productData.oldPrice || '',
        stock: productData.stock || '',
        category: productData.category?._id || productData.category || '',
        brand: productData.brand || '',
      });

      setColors(Array.isArray(productData.colors) ? productData.colors : []);
      
      if (productData.images && productData.images.length > 0) {
        setExistingImages(productData.images);
      } else if (productData.image) {
        setExistingImages([productData.image]);
      }
    }
  }, [productData]);

  // ইনপুট চেঞ্জ হ্যান্ডলার
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // কাস্টম কালার যোগ করা
  const handleAddColor = () => {
    const trimmedName = colorName.trim();
    if (!trimmedName) return;

    const exists = colors.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase());
    if (exists) {
      toast.error(`"${trimmedName}" is already added!`);
      return;
    }

    setColors((prev) => [...prev, { name: trimmedName, hex: colorHex }]);
    setColorName('');
  };

  // প্রিসেট কালার টগল (থাকলে রিমুভ হবে, না থাকলে অ্যাড হবে)
  const handleTogglePresetColor = (preset) => {
    const exists = colors.some((c) => c.name.toLowerCase() === preset.name.toLowerCase());
    if (exists) {
      setColors((prev) => prev.filter((c) => c.name.toLowerCase() !== preset.name.toLowerCase()));
    } else {
      setColors((prev) => [...prev, preset]);
    }
  };

  const removeColor = (indexToRemove) => {
    setColors((prev) => prev.filter((_, i) => i !== indexToRemove));
  };

  // ছবি সিলেক্ট হ্যান্ডলার
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImageFiles((prev) => [...prev, ...files]);
  };

  // নতুন সিলেক্ট করা ছবি রিমুভ হ্যান্ডলার
  const removeNewImage = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // আগের ছবি রিমুভ হ্যান্ডলার
  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Cloudinary তে ছবি আপলোড করার ফাংশন
  const uploadImagesToCloudinary = async () => {
    if (imageFiles.length === 0) return [];

    setUploading(true);
    const uploadedUrls = [];
    const uploadPreset = 'unsigned_preset';
    const cloudName = 'dsrs8hryx';

    for (const file of imageFiles) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);

      try {
        const res = await axios.post(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, formData);
        uploadedUrls.push(res.data.secure_url);
      } catch (error) {
        console.error("Image upload failed:", error);
        toast.error("Failed to upload some images");
      }
    }
    setUploading(false);
    return uploadedUrls;
  };

  // প্রোডাক্ট আপডেট মিউটেশন
  const updateProductMutation = useMutation({
    mutationFn: async (updatedProduct) => {
      const res = await api.put(`/products/${id}`, updatedProduct);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-products']);
      queryClient.invalidateQueries(['product', id]);
      toast.success('Product updated successfully! 🎉');
      navigate('/admin/products');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to update product');
    }
  });

  // ফর্ম সাবমিট হ্যান্ডলার
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.description || formData.description === '<p><br></p>') {
      toast.error('Please provide a product description');
      return;
    }
    
    let newUploadedUrls = [];
    if (imageFiles.length > 0) {
      newUploadedUrls = await uploadImagesToCloudinary();
    }

    const finalImages = [...existingImages, ...newUploadedUrls];

    if (finalImages.length === 0) {
      toast.error('Please upload at least one product image');
      return;
    }

    const updatedProductData = {
      ...formData,
      image: finalImages[0],
      images: finalImages,
      colors,
    };

    updateProductMutation.mutate(updatedProductData);
  };

  if (isProductLoading) return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="w-10 h-10 text-cyan-600 animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden my-6">
      
      {/* Header */}
      <div className="p-6 border-b border-gray-100 flex items-center gap-4 bg-gray-50/50">
        <Link to="/admin/products" className="p-2 bg-white text-gray-500 hover:text-cyan-600 rounded-lg shadow-sm border border-gray-200 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Edit Product</h2>
          <p className="text-sm text-gray-500 mt-1">Update product information, colors and pricing</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
        
        {/* Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Product Name *</label>
            <input 
              type="text" name="name" required value={formData.name} onChange={handleChange}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Category *</label>
            <select 
              name="category" required value={formData.category} onChange={handleChange}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors cursor-pointer"
            >
              <option value="" disabled>Select Category</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Brand</label>
            <input 
              type="text" name="brand" value={formData.brand} onChange={handleChange}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Selling Price (৳) *</label>
            <input 
              type="number" name="price" required min="0" value={formData.price} onChange={handleChange}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Old Price (৳)</label>
            <input 
              type="number" name="oldPrice" min="0" value={formData.oldPrice} onChange={handleChange}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Stock Quantity *</label>
            <input 
              type="number" name="stock" required min="0" value={formData.stock} onChange={handleChange}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors"
            />
          </div>
        </div>

        {/* Product Colors Section (Optional) */}
        <div className="bg-gray-50/80 p-4 md:p-5 rounded-xl border border-gray-200 space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-700 uppercase flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-cyan-600" /> Available Colors (Optional)
            </label>
            {colors.length > 0 && (
              <span className="text-xs font-semibold text-cyan-700">{colors.length} selected</span>
            )}
          </div>

          {/* Quick Preset Swatches */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 mr-1">Quick Select:</span>
            {PRESET_COLORS.map((preset) => {
              const isSelected = colors.some((c) => c.name.toLowerCase() === preset.name.toLowerCase());
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleTogglePresetColor(preset)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-50 border-cyan-600 text-cyan-800 shadow-sm'
                      : 'bg-white border-gray-200 text-gray-700 hover:border-cyan-400'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-gray-300 shrink-0"
                    style={{ backgroundColor: preset.hex }}
                  />
                  {preset.name}
                </button>
              );
            })}
          </div>

          {/* Custom Color Picker + Name Input */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex items-center gap-2.5 flex-1">
              <input
                type="color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                title="Choose custom color"
                className="w-12 h-11 p-1 bg-white border border-gray-200 rounded-xl cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={colorName}
                onChange={(e) => setColorName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddColor();
                  }
                }}
                placeholder="Custom color name (e.g. Midnight Blue)"
                className="flex-1 p-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={handleAddColor}
              className="bg-cyan-600 text-white px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-cyan-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Color
            </button>
          </div>

          {/* Added Colors Preview Badges */}
          {colors.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200/80">
              {colors.map((c, index) => (
                <div
                  key={index}
                  className="inline-flex items-center gap-2 bg-white border border-gray-200 px-3 py-1.5 rounded-full text-xs font-bold text-gray-800 shadow-sm"
                >
                  <span
                    className="w-4 h-4 rounded-full border border-gray-300 shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                  <button
                    type="button"
                    onClick={() => removeColor(index)}
                    title="Remove color"
                    className="text-gray-400 hover:text-red-500 transition-colors ml-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rich Text Description (ReactQuill) */}
        <div className="pt-2 mb-14 md:mb-16">
          <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Product Description *</label>
          <div className="h-56 md:h-64 mb-12">
            <ReactQuill
              theme="snow"
              value={formData.description}
              onChange={(value) => setFormData((prev) => ({ ...prev, description: value }))}
              className="h-full rounded-lg bg-white"
            />
          </div>
        </div>

        {/* Image Upload Section */}
        <div className="pt-4 border-t border-gray-100">
          <label className="block text-xs font-bold text-gray-600 uppercase mb-3">Product Images</label>
          
          <div className="flex flex-wrap gap-4 mb-4">
            {/* Existing Images */}
            {existingImages.map((url, index) => (
              <div key={`existing-${index}`} className="relative w-24 h-24 rounded-xl border border-gray-200 overflow-hidden group">
                <img src={url} alt="product" className="w-full h-full object-cover" />
                <button 
                  type="button" onClick={() => removeExistingImage(index)}
                  className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <X className="w-6 h-6 text-white bg-red-500 rounded-full p-1" />
                </button>
              </div>
            ))}
            
            {/* New Selected Images */}
            {imageFiles.map((file, index) => (
              <div key={`new-${index}`} className="relative w-24 h-24 rounded-xl border border-gray-200 overflow-hidden group">
                <img src={URL.createObjectURL(file)} alt="preview" className="w-full h-full object-cover" />
                <button 
                  type="button" onClick={() => removeNewImage(index)}
                  className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <X className="w-6 h-6 text-white bg-red-500 rounded-full p-1" />
                </button>
                <span className="absolute bottom-0 left-0 w-full bg-cyan-600/80 text-[9px] text-white font-bold text-center py-0.5">NEW</span>
              </div>
            ))}

            {/* Upload Button */}
            <label className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:bg-cyan-50 hover:border-cyan-400 transition-colors">
              <Upload className="w-6 h-6 text-gray-400 mb-1" />
              <span className="text-[10px] font-bold text-gray-500">Upload</span>
              <input type="file" multiple accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-6 border-t border-gray-100 flex justify-end">
          <button 
            type="submit" 
            disabled={updateProductMutation.isPending || uploading}
            className="flex items-center gap-2 bg-cyan-600 text-white px-8 py-3.5 rounded-xl font-bold shadow-lg shadow-cyan-600/20 hover:bg-cyan-700 hover:shadow-cyan-600/40 transition-all disabled:opacity-70 text-sm cursor-pointer"
          >
            {updateProductMutation.isPending || uploading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...</>
            ) : (
              <><Save className="w-4 h-4" /> Update Product</>
            )}
          </button>
        </div>

      </form>
    </div>
  );
};

export default EditProduct;