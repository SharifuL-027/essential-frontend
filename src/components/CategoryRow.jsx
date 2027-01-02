import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Loader2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import ProductCard from './ProductCard';

const CategoryRow = ({ title }) => {
  const [products, setProducts] = useState([]);
  const [categorySlug, setCategorySlug] = useState('');
  const [loading, setLoading] = useState(true);

  const scrollContainerRef = useRef(null);
  const directionRef = useRef(1); // 1 = বাম থেকে ডানে, -1 = ডান থেকে বামে
  const scrollPosRef = useRef(0);
  const isPausedRef = useRef(false);
  const resumeTimeoutRef = useRef(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL;
        const response = await axios.get(`${apiUrl}/products`);

        const productsArray = Array.isArray(response.data)
          ? response.data
          : response.data.products || response.data.data || [];

        const filteredProducts = productsArray.filter((product) => {
          const categoryName =
            typeof product.category === 'object'
              ? product.category?.name
              : product.category;
          return categoryName?.toLowerCase() === title.toLowerCase();
        });

        // ক্যাটাগরির slug বের করা (View All লিংকের জন্য)
        const matchedCatObj = filteredProducts.find(
          (p) => typeof p.category === 'object' && p.category?.slug
        )?.category;

        const fallbackSlug = title
          .toLowerCase()
          .trim()
          .replace(/\s+/g, '-')
          .replace(/[^\w-]+/g, '');

        setCategorySlug(matchedCatObj?.slug || fallbackSlug);
        setProducts(filteredProducts);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching category products:', error);
        setLoading(false);
      }
    };

    fetchProducts();
  }, [title]);

  // Continuous Ping-Pong Auto Scroll (Left -> Right, তারপর Right -> Left)
  useEffect(() => {
    if (loading || products.length === 0) return;

    let animationFrameId;
    const speed = 0.65; // স্ক্রল স্পিড

    const step = () => {
      const el = scrollContainerRef.current;
      if (el && !isPausedRef.current) {
        const maxScroll = el.scrollWidth - el.clientWidth;

        if (maxScroll > 2) {
          scrollPosRef.current += directionRef.current * speed;

          if (scrollPosRef.current >= maxScroll) {
            scrollPosRef.current = maxScroll;
            directionRef.current = -1; // ডান প্রান্তে গেলে উল্টো দিকে ফিরবে
          } else if (scrollPosRef.current <= 0) {
            scrollPosRef.current = 0;
            directionRef.current = 1; // বাম প্রান্তে গেলে আবার ডানে যাবে
          }

          el.scrollLeft = scrollPosRef.current;
        }
      }
      animationFrameId = requestAnimationFrame(step);
    };

    animationFrameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    };
  }, [loading, products]);

  // ম্যানুয়ালি Left / Right অ্যারো ক্লিক করলে স্ক্রল
  const handleManualScroll = (dir) => {
    const el = scrollContainerRef.current;
    if (!el) return;

    isPausedRef.current = true;
    const scrollAmount = Math.max(260, el.clientWidth * 0.6);
    const targetPos = Math.max(
      0,
      Math.min(el.scrollWidth - el.clientWidth, el.scrollLeft + dir * scrollAmount)
    );

    el.scrollTo({ left: targetPos, behavior: 'smooth' });
    scrollPosRef.current = targetPos;
    directionRef.current = dir;

    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      if (scrollContainerRef.current) {
        scrollPosRef.current = scrollContainerRef.current.scrollLeft;
      }
      isPausedRef.current = false;
    }, 1500);
  };

  // মোবাইলে টাচ শেষ হলে কিছুক্ষণ পর আবার অটো-স্ক্রল চালু হবে
  const handleTouchEnd = () => {
    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      if (scrollContainerRef.current) {
        scrollPosRef.current = scrollContainerRef.current.scrollLeft;
      }
      isPausedRef.current = false;
    }, 1500);
  };

  return (
    <div className="py-5 bg-[#FAFAFA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-4 sm:p-6">
          
          {/* Header: বামে Category Title, ডানে View All Button */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <h3 className="text-base sm:text-xl font-bold text-gray-800 uppercase tracking-wide flex items-center gap-2.5">
              <span className="w-1 h-6 bg-cyan-600 rounded-full shrink-0"></span>
              <span>{title}</span>
            </h3>

            {/* আপনার App.jsx-এ ক্যাটাগরি রাউট ভিন্ন হলে নিচের to="..." পাথটি পরিবর্তন করে নিতে পারেন */}
            <Link
              to={`/category/${categorySlug}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm sm:text-base font-bold text-black bg-[#00c6f8] hover:bg-[#00c6f8] hover:text-black border border-[#00c6f8] transition-all shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="w-3 h-1 md:h-1 md:w-1" strokeWidth={0} style={{ strokeWidth: 0 }} />
            </Link>
          </div>

          {/* Product Carousel অথবা Empty State */}
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="w-8 h-8 text-cyan-600 animate-spin" />
            </div>
          ) : products.length > 0 ? (
            <div
              className="relative"
              onMouseEnter={() => {
                isPausedRef.current = true;
              }}
              onMouseLeave={() => {
                if (scrollContainerRef.current) {
                  scrollPosRef.current = scrollContainerRef.current.scrollLeft;
                }
                isPausedRef.current = false;
              }}
              onTouchStart={() => {
                isPausedRef.current = true;
              }}
              onTouchEnd={handleTouchEnd}
            >
              {/* Left Arrow (একদম মাঝখানে এবং মোবাইলে সবসময় Cyan) */}
              <button
                type="button"
                onClick={() => handleManualScroll(-1)}
                aria-label="Scroll Left"
                className="absolute -left-3 sm:-left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shadow-md border transition-all cursor-pointer bg-cyan-600 text-white border-cyan-600 md:bg-white md:text-gray-700 md:border-gray-200 md:hover:bg-cyan-600 md:hover:text-white md:hover:border-cyan-600"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              {/* Horizontal Scrollable Product Track */}
              <div
                ref={scrollContainerRef}
                className="flex gap-4 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] py-1"
              >
                {products.map((product) => (
                  <div
                    key={product._id}
                    className="w-[calc(50%-8px)] sm:w-[calc(33.333%-11px)] md:w-[calc(25%-12px)] lg:w-[calc(20%-13px)] xl:w-[calc(16.666%-14px)] shrink-0"
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {/* Right Arrow (একদম মাঝখানে এবং মোবাইলে সবসময় Cyan) */}
              <button
                type="button"
                onClick={() => handleManualScroll(1)}
                aria-label="Scroll Right"
                className="absolute -right-3 sm:-right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shadow-md border transition-all cursor-pointer bg-cyan-600 text-white border-cyan-600 md:bg-white md:text-gray-700 md:border-gray-200 md:hover:bg-cyan-600 md:hover:text-white md:hover:border-cyan-600"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          ) : (
            <div className="flex justify-center items-center py-10 text-gray-400 text-sm">
              এই ক্যাটাগরিতে এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default CategoryRow;