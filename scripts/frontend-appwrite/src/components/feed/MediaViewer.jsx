import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReportButton from '@/components/common/ReportButton';

export default function MediaViewer({ mediaUrls, initialIndex = 0, onClose, targetType, targetId, user }) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrevious();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex]);

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : mediaUrls.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < mediaUrls.length - 1 ? prev + 1 : 0));
  };

  if (!mediaUrls || mediaUrls.length === 0) return null;

  const currentMedia = mediaUrls[currentIndex];
  const isVideo = currentMedia?.includes('.mp4') || currentMedia?.includes('.webm') || currentMedia?.includes('.mov');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
        onClick={onClose}
      >
        {/* Close Button and Report Button */}
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          {user && targetType && targetId && (
            <ReportButton 
              targetType={targetType} 
              targetId={targetId}
            />
          )}
          <button
            onClick={onClose}
            className="p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
          >
            <X className="h-6 w-6 text-white" />
          </button>
        </div>

        {/* Navigation Buttons */}
        {mediaUrls.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePrevious();
              }}
              className="absolute left-4 z-10 p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
            >
              <ChevronLeft className="h-6 w-6 text-white" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-4 z-10 p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
            >
              <ChevronRight className="h-6 w-6 text-white" />
            </button>
          </>
        )}

        {/* Media Container */}
        <div
          className="max-w-[90vw] max-h-[90vh] flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="relative"
            >
              {isVideo ? (
                <video
                  src={currentMedia}
                  controls
                  autoPlay
                  className="max-w-full max-h-[90vh] rounded-lg"
                />
              ) : (
                <img
                  src={currentMedia}
                  alt={`Media ${currentIndex + 1}`}
                  className="max-w-full max-h-[90vh] rounded-lg object-contain"
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Counter */}
        {mediaUrls.length > 1 && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 bg-black/50 rounded-full text-white text-sm">
            {currentIndex + 1} / {mediaUrls.length}
          </div>
        )}

        {/* Thumbnails */}
        {mediaUrls.length > 1 && (
          <div className="absolute bottom-16 left-1/2 transform -translate-x-1/2 flex gap-2 max-w-[90vw] overflow-x-auto px-4">
            {mediaUrls.map((url, idx) => {
              const isVideoThumb = url?.includes('.mp4') || url?.includes('.webm') || url?.includes('.mov');
              return (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentIndex(idx);
                  }}
                  className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                    idx === currentIndex
                      ? 'border-[#00E676] scale-110'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  {isVideoThumb ? (
                    <video
                      src={url}
                      className="w-full h-full object-cover"
                      muted
                    />
                  ) : (
                    <img
                      src={url}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
