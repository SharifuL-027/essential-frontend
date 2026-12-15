import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Heart, Eye, X, Check, ShoppingCart, Plus, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const ProductCard = ({ product }) => {
  const [isWishlisted, setIsWishlisted] = useState(false);

  // Quick Color Modal স্টেটসমূহ
  const [showColorModal, setShowColorModal] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null);
  const [modalQty, setModalQty] = useState(1);

  // স্টক ও কালার চেক
  const availableStock = Number(product.stock ?? 0);
  const isOutOfStock = availableStock <= 0;
  const hasColors = Array.isArray(product.colors) && product.colors.length > 0;

  useEffect(() => {
    const wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
    const exists = wishlist.some((item) => item._id === product._id);
    setIsWishlisted(exists);
  }, [product._id]);

  const toggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
    const exists = wishlist.some((item) => item._id === product._id);

    if (exists) {
      wishlist = wishlist.filter((item) => item._id !== product._id);
      setIsWishlisted(false);
      toast.error('Removed from Wishlist 💔', {
        style: { border: '1px solid #fecaca', color: '#ef4444' },
      });
    } else {
      wishlist.push(product);
      setIsWishlisted(true);
      toast.success('Added to Wishlist! ❤️', {
        style: { border: '1px solid #fecaca', color: '#ef4444' },
        iconTheme: { primary: '#ef4444', secondary: '#fff' },
      });
    }

    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    window.dispatchEvent(new Event('storage'));
  };

  // কার্টে আইটেম যোগ করার মূল ফাংশন (কালার ভ্যারিয়েন্টসহ)
  const addItemToCart = (chosenColor = null, qtyToAdd = 1) => {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];

    // এই প্রোডাক্টের সব কালার মিলিয়ে কার্টে মোট কতটি আছে
    const totalProductQtyInCart = cart
      .filter((item) => item._id === product._id)
      .reduce((sum, item) => sum + Number(item.quantity || 1), 0);

    if (totalProductQtyInCart + qtyToAdd > availableStock) {
      const remaining = Math.max(0, availableStock - totalProductQtyInCart);
      toast.error(
        remaining > 0
          ? `Only ${remaining} more item(s) can be added!`
          : `Maximum stock reached! Only ${availableStock} item(s) available.`
      );
      return false;
    }

    const chosenColorName = chosenColor?.name || '';
    const existingIndex = cart.findIndex(
      (item) =>
        item._id === product._id &&
        (item.selectedColor?.name || '') === chosenColorName
    );

    if (existingIndex > -1) {
      cart[existingIndex].quantity =
        Number(cart[existingIndex].quantity || 1) + qtyToAdd;
      cart[existingIndex].stock = availableStock;
    } else {
      cart.push({
        ...product,
        stock: availableStock,
        quantity: qtyToAdd,
        selectedColor: chosenColor,
      });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('storage'));

    toast.success(
      chosenColorName
        ? `Added (${chosenColorName}) to cart! 🛒`
        : 'Added to cart successfully! 🛒',
      {
        style: { border: '1px solid #67e8f9', color: '#0891b2' },
        iconTheme: { primary: '#06b6d4', secondary: '#fff' },
      }
    );
    return true;
  };

  // কার্ডের Add to Cart বাটনে ক্লিক করলে
  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (isOutOfStock) {
      toast.error('Sorry, this product is out of stock!');
      return;
    }

    // যদি প্রোডাক্টে কালার থাকে তবে Quick Color Modal ওপেন করবে
    if (hasColors) {
      const cart = JSON.parse(localStorage.getItem('cart')) || [];
      const totalInCart = cart
        .filter((item) => item._id === product._id)
        .reduce((sum, item) => sum + Number(item.quantity || 1), 0);

      if (totalInCart >= availableStock) {
        toast.error(`Maximum stock reached! Only ${availableStock} item(s) available.`);
        return;
      }

      setSelectedColor(product.colors[0]);
      setModalQty(1);
      setShowColorModal(true);
      return;
    }

    // কালার না থাকলে সরাসরি কার্টে যোগ করবে
    addItemToCart(null, 1);
  };

  // মোডাল থেকে কালার কনফার্ম করে কার্টে যোগ করা
  const handleConfirmColorAdd = () => {
    if (!selectedColor) {
      toast.error('Please select a color first!');
      return;
    }
    const added = addItemToCart(selectedColor, modalQty);
    if (added) {
      setShowColorModal(false);
    }
  };

  const priceNum = Number(product.price) || 0;
  const oldPriceNum = Number(product.oldPrice) || 0;
  const discount =
    oldPriceNum > priceNum
      ? Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100)
      : 0;

  // মোডালের জন্য অবশিষ্ট স্টক হিসাব
  const getRemainingStock = () => {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalInCart = cart
      .filter((item) => item._id === product._id)
      .reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    return Math.max(1, availableStock - totalInCart);
  };

  return (
    <>
      <div className="flex flex-col group w-full">
        {/* --- Image Container (Hover Area) --- */}
        <div className="relative bg-[#cfd4dc] aspect-square flex justify-center items-center overflow-hidden mb-3 md:mb-4 rounded-md">
          {/* Clickable Image */}
          <Link
            to={`/product/${product._id}`}
            className="absolute inset-0 flex justify-center items-center z-0"
          >
            <img
              src={product.image || product.images?.[0] || 'https://placehold.co/300'}
              alt={product.name}
              className={`w-full h-full object-cover mix-blend-multiply hover:scale-[1.15] transition-transform duration-500 ease-out ${
                isOutOfStock ? 'opacity-65' : ''
              }`}
            />
          </Link>

          {/* Top Left Badges (আরও বাম দিকে সরানো হয়েছে) */}
          <div className="absolute top-2 left-1 md:top-3 md:left-1.5 flex flex-col gap-1 z-10 pointer-events-none">
            {isOutOfStock && (
              <span className="bg-red-600 text-white text-[9px] md:text-[11px] roboto-bold px-1.5 md:px-2 py-0.5 md:py-1 shadow-sm uppercase tracking-wider rounded-sm w-max">
                Out of Stock
              </span>
            )}
            {discount > 0 && !isOutOfStock && (
              <span className="bg-cyan-600 text-white text-[9px] md:text-[11px] roboto-bold px-1.5 md:px-2 py-0.5 md:py-1 shadow-sm w-max rounded-sm">
                -{discount}%
              </span>
            )}
          </div>

          {/* Action Icons */}
          <div className="absolute top-2 right-2 md:top-4 md:right-4 flex flex-col gap-1.5 md:gap-2 z-10 lg:opacity-0 lg:group-hover:opacity-100 lg:translate-x-4 lg:group-hover:translate-x-0 transition-all duration-300">
            <button
              type="button"
              onClick={toggleWishlist}
              className={`w-7 h-7 md:w-9 md:h-9 bg-white/90 backdrop-blur-sm md:bg-white flex justify-center items-center transition-colors shadow-sm rounded-md cursor-pointer ${
                isWishlisted ? 'text-red-500' : 'text-gray-500 hover:text-cyan-500'
              }`}
              title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart className={`w-3.5 h-3.5 md:w-4 md:h-4 ${isWishlisted ? 'fill-red-500' : ''}`} />
            </button>

            <Link
              to={`/product/${product._id}`}
              className="w-7 h-7 md:w-9 md:h-9 bg-white/90 backdrop-blur-sm md:bg-white justify-center items-center text-gray-500 hover:text-cyan-500 transition-colors shadow-sm rounded-md hidden md:flex"
            >
              <Eye className="w-3.5 h-3.5 md:w-4 md:h-4" />
            </Link>
          </div>

          {/* Add to Cart Button */}
          <div className="absolute bottom-2 md:bottom-5 left-1/2 -translate-x-1/2 w-[90%] md:w-[85%] z-10 lg:opacity-0 lg:group-hover:opacity-100 lg:translate-y-4 lg:group-hover:translate-y-0 transition-all duration-300">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className="w-full bg-white/95 backdrop-blur-sm md:bg-white text-[#1e293b] roboto-bold uppercase tracking-wider py-1.5 md:py-2.5 text-[10px] md:text-xs shadow-lg hover:bg-cyan-500 hover:text-white transition-colors rounded-md disabled:bg-gray-200 disabled:text-gray-500 disabled:hover:bg-gray-200 disabled:hover:text-gray-500 disabled:cursor-not-allowed cursor-pointer"
            >
              {isOutOfStock ? 'Out of Stock' : 'Add to cart'}
            </button>
          </div>
        </div>

        {/* --- Product Details --- */}
        <div className="text-center px-1 md:px-2">
          <Link to={`/product/${product._id}`}>
            <h3 className="text-gray-800 roboto-semibold text-[12px] sm:text-[13px] md:text-[14px] leading-snug line-clamp-2 md:truncate hover:text-cyan-600 transition-colors min-h-9 md:min-h-auto">
              {product.name}
            </h3>
          </Link>

          <div className="mt-1 md:mt-2 flex flex-wrap items-center justify-center gap-1.5 md:gap-2">
            <span className="text-cyan-600 roboto-bold text-sm sm:text-base md:text-lg">
              ৳ {priceNum.toLocaleString()}
            </span>
            {oldPriceNum > priceNum && (
              <span className="text-gray-400 line-through text-[10px] md:text-xs roboto-medium">
                ৳ {oldPriceNum.toLocaleString()}
              </span>
            )}
          </div>

          {/* Available Color Dots Preview on Card */}
          {hasColors && (
            <div className="mt-1.5 flex items-center justify-center gap-1.5">
              {product.colors.slice(0, 5).map((c, idx) => (
                <span
                  key={idx}
                  title={c.name}
                  className="w-3 h-3 rounded-full border border-gray-300 shadow-2xs"
                  style={{ backgroundColor: c.hex || '#000000' }}
                />
              ))}
              {product.colors.length > 5 && (
                <span className="text-[10px] text-gray-500 font-semibold">
                  +{product.colors.length - 5}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* --- Quick Color Selection Modal (Portal) --- */}
      {showColorModal &&
        createPortal(
          <div
            onClick={() => setShowColorModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                  Select Product Color
                </h3>
                <button
                  type="button"
                  onClick={() => setShowColorModal(false)}
                  className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-5">
                {/* Product Mini Info */}
                <div className="flex items-center gap-3.5 bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                  <img
                    src={product.image || product.images?.[0] || 'https://placehold.co/100'}
                    alt={product.name}
                    className="w-16 h-16 rounded-lg object-cover border border-gray-200 bg-white shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900 line-clamp-2 leading-snug">
                      {product.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-cyan-600 font-black text-base">
                        ৳ {priceNum.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-gray-500 font-medium">
                        • Stock: {availableStock}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Color Options */}
                <div>
                  <p className="text-xs font-bold text-gray-600 uppercase mb-2.5">
                    Color:{' '}
                    <span className="text-cyan-600">
                      {selectedColor?.name || 'Choose one'}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {product.colors.map((color, idx) => {
                      const isSelected = selectedColor?.name === color.name;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-cyan-600 bg-cyan-50/70 text-cyan-900 shadow-xs'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-cyan-300'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center shrink-0"
                            style={{ backgroundColor: color.hex || '#000000' }}
                          >
                            {isSelected && (
                              <Check
                                className={`w-2.5 h-2.5 ${
                                  color.hex?.toLowerCase() === '#ffffff' ||
                                  color.name?.toLowerCase() === 'white'
                                    ? 'text-gray-900'
                                    : 'text-white'
                                }`}
                              />
                            )}
                          </span>
                          <span>{color.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity Selector */}
                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <span className="text-xs font-bold text-gray-600 uppercase">
                    Quantity
                  </span>
                  <div className="flex items-center border border-gray-200 rounded-xl p-1 bg-gray-50">
                    <button
                      type="button"
                      onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                      disabled={modalQty <= 1}
                      className="w-8 h-8 flex items-center justify-center bg-white rounded-lg text-gray-700 shadow-2xs disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-bold text-gray-900">
                      {modalQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setModalQty((q) => Math.min(getRemainingStock(), q + 1))
                      }
                      disabled={modalQty >= getRemainingStock()}
                      className="w-8 h-8 flex items-center justify-center bg-white rounded-lg text-gray-700 shadow-2xs disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center gap-3 px-5 py-4 border-t border-gray-100 bg-gray-50">
                <button
                  type="button"
                  onClick={() => setShowColorModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmColorAdd}
                  className="flex-1 bg-cyan-600 text-white py-2.5 px-5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md shadow-cyan-600/20 hover:bg-cyan-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" /> Add to Cart
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default ProductCard;