import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  Facebook, 
  MessageCircle, 
  Twitter, 
  Linkedin, 
  Link as LinkIcon, 
  Share2,
  Copy,
  Check,
  Send
} from 'lucide-react';

export default function ShareModal({ open, onClose, postUrl, postTitle, postDescription, postImage }) {
  const [copied, setCopied] = useState(false);

  const shareToFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const shareToWhatsApp = () => {
    const text = `${postTitle}\n\n${postUrl}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const shareToTwitter = () => {
    const text = `${postTitle} ${postUrl}`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(postUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const shareToLinkedIn = () => {
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const shareToTelegram = () => {
    const text = `${postTitle}\n\n${postUrl}`;
    const url = `https://t.me/share/url?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(postTitle)}`;
    window.open(url, '_blank');
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        const shareData = {
          title: postTitle,
          text: postDescription || postTitle,
          url: postUrl
        };

        // Add image if available (some browsers support it)
        if (postImage) {
          try {
            const response = await fetch(postImage);
            const blob = await response.blob();
            const file = new File([blob], 'post-image.jpg', { type: blob.type });
            shareData.files = [file];
          } catch (error) {
            // Image sharing not supported, continue without it
          }
        }

        await navigator.share(shareData);
        onClose();
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error sharing:', error);
        }
      }
    }
  };

  const shareOptions = [
    {
      name: 'Facebook',
      icon: Facebook,
      color: 'bg-blue-600 hover:bg-blue-700',
      action: shareToFacebook
    },
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      color: 'bg-green-600 hover:bg-green-700',
      action: shareToWhatsApp
    },
    {
      name: 'Twitter',
      icon: Twitter,
      color: 'bg-sky-500 hover:bg-sky-600',
      action: shareToTwitter
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      color: 'bg-blue-700 hover:bg-blue-800',
      action: shareToLinkedIn
    },
    {
      name: 'Telegram',
      icon: Send,
      color: 'bg-blue-500 hover:bg-blue-600',
      action: shareToTelegram
    },
    {
      name: 'Copiar Link',
      icon: copied ? Check : Copy,
      color: 'bg-muted hover:bg-muted/80',
      action: copyToClipboard
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground p-6 max-w-md">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Partilhar Publicação
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Share options grid */}
          <div className="grid grid-cols-3 gap-3">
            {shareOptions.map((option) => {
              const Icon = option.icon;
              return (
                <Button
                  key={option.name}
                  onClick={option.action}
                  className={`flex flex-col items-center justify-center gap-2 h-20 ${option.color} text-white`}
                  variant="default"
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{option.name}</span>
                </Button>
              );
            })}
          </div>

          {/* Native share button (mobile) */}
          {navigator.share && (
            <Button
              onClick={shareNative}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              variant="default"
            >
              <Share2 className="h-4 w-4 mr-2" />
              Partilhar (Nativo)
            </Button>
          )}

          {/* URL preview */}
          <div className="pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground mb-2">Link da publicação:</p>
            <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
              <LinkIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <p className="text-sm text-foreground truncate flex-1">{postUrl}</p>
              {copied && (
                <span className="text-xs text-green-500 flex-shrink-0">Copiado!</span>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
