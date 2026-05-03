import React, { useEffect } from 'react';

interface AdBannerProps {
  slot: string;
  format?: 'auto' | 'fluid' | 'rectangle';
  responsive?: 'true' | 'false';
  style?: React.CSSProperties;
}

const AdBanner: React.FC<AdBannerProps> = ({ 
  slot, 
  format = 'auto', 
  responsive = 'true',
  style = { display: 'block', minWidth: '250px', minHeight: '50px' }
}) => {
  const pushed = React.useRef(false);

  useEffect(() => {
    // React 18 Strict Mode might run useEffect twice in dev.
    // We must ensure push() is only called once per mount.
    if (pushed.current) return;

    const initAd = () => {
      try {
        // @ts-ignore
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushed.current = true;
      } catch (e) {
        console.error('AdSense error:', e);
      }
    };

    // Delay initialization slightly to ensure the container has dimensions
    // and is part of the layout, preventing availableWidth=0 errors.
    const timer = setTimeout(initAd, 500);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="ad-container my-4 overflow-hidden rounded-lg bg-gray-50/50 flex justify-center items-center w-full min-h-[90px]">
      <ins
        className="adsbygoogle"
        style={style}
        data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive}
      />
    </div>
  );
};

export default AdBanner;
