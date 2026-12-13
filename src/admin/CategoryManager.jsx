import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api/axiosConfig';
import { Trash2, Loader2, Plus, Tags, ArrowUp, ArrowDown, Pencil, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';

const CategoryManager = () => {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [order, setOrder] = useState('');
  const [isReordering, setIsReordering] = useState(false);

  // Inline Edit States
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({ name: '', slug: '', order: 0 });

  const queryClient = useQueryClient();

  // ক্যাটাগরি ফেচ করা
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/categories');
      return res.data;
    }
  });

  // Serial (order) অনুযায়ী সাজানো তালিকা
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const orderA = a.order !== undefined && a.order !== null ? Number(a.order) : 9999;
      const orderB = b.order !== undefined && b.order !== null ? Number(b.order) : 9999;
      return orderA - orderB;
    });
  }, [categories]);

  // ক্যাটাগরি অ্যাড করা
  const addMutation = useMutation({
    mutationFn: async (newCat) => await api.post('/categories', newCat),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setName('');
      setSlug('');
      setOrder('');
      toast.success('Category added successfully!');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to add category');
    }
  });

  // ক্যাটাগরি আপডেট করা (নাম, স্লাগ বা সিরিয়াল)
  const updateMutation = useMutation({
    mutationFn: async ({ id, updatedData }) => await api.put(`/categories/${id}`, updatedData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setEditingId(null);
      toast.success('Category updated!');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to update category');
    }
  });

  // ক্যাটাগরি ডিলিট করা
  const deleteMutation = useMutation({
    mutationFn: async (id) => await api.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Category deleted!');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to delete category');
    }
  });

  // নাম লিখলে অটো স্লাগ তৈরি হবে
  const handleNameChange = (e) => {
    const val = e.target.value;
    setName(val);
    setSlug(val.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;

    addMutation.mutate({
      name: name.trim(),
      slug: slug.trim(),
      ...(order !== '' && { order: Number(order) }),
    });
  };

  // এক ক্লিকে ওপরে-নিচে (↑ / ↓) সিরিয়াল পরিবর্তন করা
  const handleMove = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedCategories.length || isReordering) return;

    setIsReordering(true);
    try {
      const reordered = [...sortedCategories];
      const [movedItem] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, movedItem);

      // প্রতিটি ক্যাটাগরিকে ১ থেকে ক্রমানুসারে নতুন order নম্বর দেওয়া
      const updates = reordered
        .map((cat, idx) => ({ id: cat._id, newOrder: idx + 1, oldOrder: cat.order }))
        .filter((item) => item.newOrder !== item.oldOrder);

      await Promise.all(
        updates.map((item) => api.put(`/categories/${item.id}`, { order: item.newOrder }))
      );

      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Display order updated!');
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to reorder categories');
    } finally {
      setIsReordering(false);
    }
  };

  const startEditing = (cat, index) => {
    setEditingId(cat._id);
    setEditData({
      name: cat.name,
      slug: cat.slug,
      order: cat.order ?? index + 1,
    });
  };

  const handleSaveEdit = (id) => {
    if (!editData.name.trim() || !editData.slug.trim()) {
      toast.error('Name and slug are required');
      return;
    }
    updateMutation.mutate({
      id,
      updatedData: {
        name: editData.name.trim(),
        slug: editData.slug.trim(),
        order: Number(editData.order) || 0,
      },
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Add Form */}
      <div className="lg:col-span-1">
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Tags className="w-5 h-5 text-cyan-600" /> Add Category
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Name</label>
              <input 
                type="text" 
                value={name} 
                onChange={handleNameChange} 
                required 
                className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:border-cyan-600" 
                placeholder="e.g. Smart Watch" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Slug</label>
              <input 
                type="text" 
                value={slug} 
                onChange={(e) => setSlug(e.target.value)} 
                required 
                className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:border-cyan-600" 
                placeholder="smart-watch" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1">
                Display Serial (Optional)
              </label>
              <input 
                type="number" 
                min="1"
                value={order} 
                onChange={(e) => setOrder(e.target.value)} 
                className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:border-cyan-600" 
                placeholder={`e.g. ${sortedCategories.length + 1} (1 shows first)`} 
              />
            </div>

            <button 
              type="submit" 
              disabled={addMutation.isPending} 
              className="w-full bg-cyan-600 text-white py-2.5 rounded-lg font-bold hover:bg-cyan-700 transition flex justify-center items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Save Category</>}
            </button>
          </div>
        </form>
      </div>

      {/* Category List with Serial Control */}
      <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900">Homepage Category Order</h3>
            <p className="text-xs text-gray-500 mt-0.5">Use arrows or edit serial number to arrange homepage sections</p>
          </div>
          {isReordering && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving order...
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-8 h-8 text-cyan-600 animate-spin" />
          </div>
        ) : sortedCategories.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 font-bold border-b border-gray-100">
                  <th className="p-4 w-28">Serial</th>
                  <th className="p-4">Category Name</th>
                  <th className="p-4">Slug</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-gray-50">
                {sortedCategories.map((cat, index) => {
                  const isEditing = editingId === cat._id;

                  return (
                    <tr key={cat._id} className="hover:bg-gray-50 transition">
                      {/* Serial & Move Up/Down */}
                      <td className="p-4">
                        {isEditing ? (
                          <input
                            type="number"
                            min="1"
                            value={editData.order}
                            onChange={(e) => setEditData({ ...editData, order: e.target.value })}
                            className="w-16 px-2 py-1 border border-cyan-500 rounded-md text-sm font-bold outline-none"
                          />
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-50 text-cyan-700 font-bold text-xs border border-cyan-100">
                              {cat.order || index + 1}
                            </span>
                            <div className="flex flex-col gap-0.5">
                              <button
                                type="button"
                                disabled={index === 0 || isReordering}
                                onClick={() => handleMove(index, 'up')}
                                title="Move Up"
                                className="p-0.5 rounded hover:bg-cyan-100 text-gray-500 hover:text-cyan-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === sortedCategories.length - 1 || isReordering}
                                onClick={() => handleMove(index, 'down')}
                                title="Move Down"
                                className="p-0.5 rounded hover:bg-cyan-100 text-gray-500 hover:text-cyan-700 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Name */}
                      <td className="p-4 font-bold text-gray-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editData.name}
                            onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                            className="w-full px-2.5 py-1 border border-cyan-500 rounded-md text-sm font-semibold outline-none"
                          />
                        ) : (
                          cat.name
                        )}
                      </td>

                      {/* Slug */}
                      <td className="p-4 text-gray-500 font-mono text-xs">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editData.slug}
                            onChange={(e) => setEditData({ ...editData, slug: e.target.value })}
                            className="w-full px-2.5 py-1 border border-cyan-500 rounded-md text-xs font-mono outline-none"
                          />
                        ) : (
                          cat.slug
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                disabled={updateMutation.isPending}
                                onClick={() => handleSaveEdit(cat._id)}
                                title="Save"
                                className="text-emerald-600 hover:bg-emerald-50 p-2 rounded-lg transition cursor-pointer"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                title="Cancel"
                                className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg transition cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditing(cat, index)}
                                title="Edit Category / Serial"
                                className="text-cyan-600 hover:bg-cyan-50 p-2 rounded-lg transition cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm('Delete this category?')) deleteMutation.mutate(cat._id);
                                }}
                                title="Delete"
                                className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500 text-sm">
            No categories found. Add your first category from the left form.
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryManager;