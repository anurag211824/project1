import { useState, type ImgHTMLAttributes } from "react";
import { FALLBACK_FOOD } from "../../lib/media";

/** Image that fades in once loaded and falls back to a food photo on error. */
const SmartImage = ({ src, alt = "", className = "", ...rest }: ImgHTMLAttributes<HTMLImageElement>) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <img
      src={failed || !src ? FALLBACK_FOOD : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => {
        setFailed(true);
        setLoaded(true);
      }}
      className={`transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
      {...rest}
    />
  );
};

export default SmartImage;
