import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../api/axiosConfig';

const BrandMarquee = ({ motionStep = 0 }) => {
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const [scrollDistance, setScrollDistance] = useState(0);

  const { data: brandImages = [] } = useQuery({
    queryKey: ['brand-images'],
    queryFn: async () => {
      const res = await api.get('/settings/brands');
      return res.data.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track) return undefined;

    const updateDistance = () => {
      setScrollDistance(Math.max(0, track.scrollWidth - container.clientWidth));
    };

    updateDistance();
    const resizeObserver = new ResizeObserver(updateDistance);
    resizeObserver.observe(container);
    resizeObserver.observe(track);
    return () => resizeObserver.disconnect();
  }, [brandImages]);

  if (brandImages.length === 0) return null;

  const translateX = motionStep % 2 === 1 ? scrollDistance : 0;

  return (
    <section className="overflow-hidden bg-white py-5 md:py-7">
      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .brand-marquee-track { transition: none !important; }
        }
      `}</style>
      <div
        ref={containerRef}
        className="relative flex w-full overflow-hidden"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent md:w-20" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent md:w-20" />
        <div
          ref={trackRef}
          className="brand-marquee-track flex w-max items-center gap-4 px-5 md:gap-8 md:px-10"
          style={{
            transform: `translateX(-${translateX}px)`,
            transition: scrollDistance > 0 && motionStep > 0
              ? 'transform 900ms ease-in-out'
              : 'none',
          }}
        >
          {brandImages.map((brandImage) => {
            const image = (
              <img
                src={brandImage.url}
                alt={`${brandImage.brandName || 'Featured'} brand logo`}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            );
            const className = 'flex h-[78px] w-[142px] shrink-0 items-center justify-center md:h-[94px] md:w-[182px]';

            return brandImage.brandName ? (
              <Link
                key={brandImage._id}
                to={`/brand/${encodeURIComponent(brandImage.brandName)}`}
                title={`View ${brandImage.brandName} products`}
                className={className}
              >
                {image}
              </Link>
            ) : (
              <div key={brandImage._id} className={className}>
                {image}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default BrandMarquee;
