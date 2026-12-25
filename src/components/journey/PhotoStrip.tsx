import { useState } from "react";
import Lightbox from "./Lightbox";
import type { Experience } from "@/data/experience";

const PhotoStrip = ({ photos }: { photos: NonNullable<Experience["photos"]> }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <>
      <ul data-no-space className="mb-8 flex snap-x snap-mandatory gap-3 overflow-x-auto">
        {photos.map((photo, i) => (
          <li key={photo.src} className="shrink-0 snap-start">
            <button
              onClick={() => setOpenIndex(i)}
              aria-label={`Ampliar foto: ${photo.alt}`}
              className="block overflow-hidden rounded-xl focus-visible:-outline-offset-2"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                className="h-56 w-auto transition-transform duration-300 hover:scale-105 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>
      {openIndex !== null && (
        <Lightbox photos={photos} index={openIndex} onChange={setOpenIndex} onClose={() => setOpenIndex(null)} />
      )}
    </>
  );
};

export default PhotoStrip;
