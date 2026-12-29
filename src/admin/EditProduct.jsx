import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axiosConfig';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { Upload, X, Loader2, ArrowLeft, Save, Plus, Palette, Trash2, Wand2 } from 'lucide-react';
import toast from 'react-hot-toast';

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

// সংখ্যা ও ইউনিট থেকে ফরম্যাট করা warranty স্ট্রিং বানানো (যেমন: "1 Year", "6 Months", "7 Days")
const formatWarranty = (value, unit) => {
  const num = Number(value);
  if (!value || Number.isNaN(num) || num <= 0) return '';
  const label = num === 1 ? unit.replace(/s$/, '') : unit;
  return `${num} ${label}`;
};

// ডেটাবেস থেকে আসা warranty স্ট্রিং ভেঙে সংখ্যা ও ইউনিটে রূপান্তর করা
const parseWarranty = (str) => {
  if (!str || typeof str !== 'string') return { value: '', unit: 'Years' };
  const match = str.trim().match(/^(\d+)\s*(day|days|month|months|year|years)/i);
  if (!match) return { value: '', unit: 'Years' };
  const rawUnit = match[2].toLowerCase();
  const unit = rawUnit.startsWith('day')
    ? 'Days'
    : rawUnit.startsWith('month')
    ? 'Months'
    : 'Years';
  return { value: match[1], unit };
};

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

  // ওয়ারেন্টি স্টেটস (Optional)
  const [warrantyValue, setWarrantyValue] = useState('');
  const [warrantyUnit, setWarrantyUnit] = useState('Years');

  // কালার ভ্যারিয়েন্ট স্টেটস
  const [colors, setColors] = useState([]);
  const [colorName, setColorName] = useState('');
  const [colorHex, setColorHex] = useState('#000000');

  // স্পেসিফিকেশন ও AI পেস্ট স্টেটস
  const [specifications, setSpecifications] = useState([{ name: '', value: '' }]);
  const [aiText, setAiText] = useState('');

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

  // প্রোডাক্টের ডেটা ফেচ হলে ফর্ম, ওয়ারেন্টি, কালার ও স্পেসিফিকেশন ফিল-আপ করা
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

      const parsedWarranty = parseWarranty(productData.warranty);
      setWarrantyValue(parsedWarranty.value);
      setWarrantyUnit(parsedWarranty.unit);

      setColors(Array.isArray(productData.colors) ? productData.colors : []);

      if (Array.isArray(productData.specifications) && productData.specifications.length > 0) {
        setSpecifications(
          productData.specifications.map((spec) => ({
            name: spec.name || '',
            value: spec.value || '',
          }))
        );
      } else {
        setSpecifications([{ name: '', value: '' }]);
      }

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

  // প্রিসেট কালার টগল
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

  // স্পেসিফিকেশন হ্যান্ডলার
  const handleSpecChange = (index, field, value) => {
    const updatedSpecs = [...specifications];
    updatedSpecs[index][field] = value;
    setSpecifications(updatedSpecs);
  };

  const addSpecRow = () => {
    setSpecifications((prev) => [...prev, { name: '', value: '' }]);
  };

  const removeSpecRow = (index) => {
    setSpecifications((prev) => prev.filter((_, i) => i !== index));
  };

  // AI থেকে পেস্ট করা টেক্সট অটো-পার্স করার লজিক
  const handleAiParse = () => {
    if (!aiText.trim()) return;

    const cleanText = aiText.replace(/\*/g, '');
    const lines = cleanText.split('\n');
    const parsedSpecs = [];

    lines.forEach((line) => {
      let currentLine = line.trim();
      if (!currentLine) return;

      currentLine = currentLine.replace(/^[-•\d\.]+\s+/, '').trim();

      let name = '';
      let value = '';

      if (currentLine.includes(':')) {
        const parts = currentLine.split(':');
        name = parts.shift().trim();
        value = parts.join(':').trim();
      } else if (currentLine.includes(' - ')) {
        const parts = currentLine.split(' - ');
        name = parts.shift().trim();
        value = parts.join(' - ').trim();
      } else {
        const parts = currentLine.split(/\s{2,}|\t+/);
        if (parts.length >= 2) {
          name = parts.shift().trim();
          value = parts.join(' ').trim();
        }
      }

      if (name && value) {
        parsedSpecs.push({ name, value });
      }
    });

    if (parsedSpecs.length > 0) {
      const existingSpecs = specifications.filter(
        (spec) => spec.name.trim() !== '' || spec.value.trim() !== ''
      );
      setSpecifications([...existingSpecs, ...parsedSpecs]);
      setAiText('');
      toast.success(`${parsedSpecs.length} Specifications generated!`);
    } else {
      toast.error("Couldn't parse text. Use 'Key: Value' or 'Key - Value' format.");
    }
  };

  // ছবি সিলেক্ট হ্যান্ডলার
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (existingImages.length + imageFiles.length + files.length > 8) {
      toast.error('You can have a maximum of 8 images!');
      return;
    }
    setImageFiles((prev) => [...prev, ...files]);
  };

  const removeNewImage = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  // ব্যাকএন্ডের /upload রাউটের মাধ্যমে ছবি আপলোড
  const uploadNewImages = async () => {
    if (imageFiles.length === 0) return [];

    setUploading(true);
    const uploadedUrls = [];

    try {
      for (const file of imageFiles) {
        const uploadData = new FormData();
        uploadData.append('image', file);

        const uploadRes = await api.post('/upload', uploadData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        const url =
          uploadRes.data.image ||
          uploadRes.data.url ||
          uploadRes.data.secure_url ||
          uploadRes.data;

        if (url && typeof url === 'string') {
          uploadedUrls.push(url);
        }
      }
      return uploadedUrls;
    } catch (error) {
      console.error('Image upload failed:', error);
      toast.error(error.response?.data?.message || 'Failed to upload new images!');
      return null;
    } finally {
      setUploading(false);
    }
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
      newUploadedUrls = await uploadNewImages();
      if (newUploadedUrls === null) return;
    }

    const finalImages = [...existingImages, ...newUploadedUrls];

    if (finalImages.length === 0) {
      toast.error('Please upload at least one product image');
      return;
    }

    const cleanedSpecs = specifications.filter(
      (spec) => spec.name.trim() !== '' && spec.value.trim() !== ''
    );

    const updatedProductData = {
      ...formData,
      warranty: formatWarranty(warrantyValue, warrantyUnit),
      image: finalImages[0],
      images: finalImages,
      colors,
      specifications: cleanedSpecs,
    };

    updateProductMutation.mutate(updatedProductData);
  };

  if (isProductLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-10 h-10 text-cyan-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden my-6">
      
      {/* Header */}
      <div className="p-6 border-b border-gray-100 flex items-center gap-4 bg-gray-50/50">
        <Link to="/admin/products" className="p-2 bg-white text-gray-500 hover:text-cyan-600 rounded-lg shadow-sm border border-gray-200 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Edit Product</h2>
          <p className="text-sm text-gray-500 mt-1">Update product information, warranty, colors, specifications and pricing</p>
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

          <div>
            <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Warranty (Optional)</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                value={warrantyValue}
                onChange={(e) => setWarrantyValue(e.target.value)}
                placeholder="e.g. 7, 6, 1"
                className="flex-1 min-w-0 p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors"
              />
              <select
                value={warrantyUnit}
                onChange={(e) => setWarrantyUnit(e.target.value)}
                className="w-32 shrink-0 p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-cyan-500 transition-colors cursor-pointer"
              >
                <option value="Days">Day(s)</option>
                <option value="Months">Month(s)</option>
                <option value="Years">Year(s)</option>
              </select>
            </div>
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

        {/* Dynamic Specifications + AI Paste */}
        <div className="pt-6 border-t border-gray-100 mt-10">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 gap-3">
            <label className="block text-xs font-bold text-gray-600 uppercase">Specifications</label>
            <button
              type="button"
              onClick={addSpecRow}
              className="text-xs font-bold bg-cyan-50 text-cyan-700 border border-cyan-200 px-4 py-2 rounded-lg flex items-center gap-1.5 hover:bg-cyan-100 transition-colors w-full sm:w-auto justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Row
            </button>
          </div>

          {/* AI Paste Box */}
          <div className="mb-6 bg-gray-50/50 p-4 rounded-xl border border-gray-200">
            <label className="text-[11px] font-bold text-gray-500 uppercase mb-2 flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-cyan-600" /> Auto-fill from AI (Format: Key : Value)
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                rows="2"
                placeholder="Paste specs from ChatGPT here... e.g.&#10;RAM: 8GB&#10;Battery: 5000mAh"
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
                className="flex-1 p-3 text-sm bg-white border border-gray-200 rounded-lg outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all resize-none"
              />
              <button
                type="button"
                onClick={handleAiParse}
                className="bg-gray-800 text-white px-6 py-3 rounded-lg text-sm font-bold hover:bg-gray-900 transition-colors w-full sm:w-auto shrink-0 flex items-center justify-center cursor-pointer"
              >
                Generate
              </button>
            </div>
          </div>

          {/* Specs Rows */}
          <div className="space-y-3">
            {specifications.map((spec, index) => (
              <div
                key={index}
                className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center bg-gray-50 p-3 sm:p-0 sm:bg-transparent rounded-xl border border-gray-100 sm:border-none"
              >
                <input
                  type="text"
                  placeholder="e.g. RAM"
                  value={spec.name}
                  onChange={(e) => handleSpecChange(index, 'name', e.target.value)}
                  className="flex-1 p-3 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                />
                <input
                  type="text"
                  placeholder="e.g. 8GB"
                  value={spec.value}
                  onChange={(e) => handleSpecChange(index, 'value', e.target.value)}
                  className="flex-1 p-3 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => removeSpecRow(index)}
                  className="w-full sm:w-auto p-3 text-red-500 bg-red-50 sm:bg-transparent hover:bg-red-100 sm:hover:bg-red-50 rounded-lg flex items-center justify-center gap-2 transition-colors border border-red-100 sm:border-transparent cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> <span className="sm:hidden text-xs font-bold">Remove</span>
                </button>
              </div>
            ))}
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