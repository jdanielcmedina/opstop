import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function ValidationButtons({ 
  post, 
  validations,
  userValidation, 
  onValidate, 
  disabled 
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localValidCount, setLocalValidCount] = useState(validations?.validCount || 0);
  const [localInvalidCount, setLocalInvalidCount] = useState(validations?.invalidCount || 0);
  const [localUserValidation, setLocalUserValidation] = useState(userValidation);

  // Update local state when props change
  React.useEffect(() => {
    if (validations) {
      setLocalValidCount(validations.validCount || 0);
      setLocalInvalidCount(validations.invalidCount || 0);
    }
  }, [validations]);

  React.useEffect(() => {
    setLocalUserValidation(userValidation);
  }, [userValidation]);

  const handleValidate = async (isValid) => {
    if (disabled || isSubmitting || !onValidate) return;
    
    setIsSubmitting(true);
    
    // Optimistic update
    const previousValidation = localUserValidation;
    
    if (previousValidation?.isValid === isValid) {
      // Remove validation
      setLocalUserValidation(null);
      if (isValid) setLocalValidCount(prev => Math.max(0, prev - 1));
      else setLocalInvalidCount(prev => Math.max(0, prev - 1));
    } else {
      // Change or add validation
      if (previousValidation) {
        if (previousValidation.isValid) setLocalValidCount(prev => Math.max(0, prev - 1));
        else setLocalInvalidCount(prev => Math.max(0, prev - 1));
      }
      
      setLocalUserValidation({ isValid });
      if (isValid) setLocalValidCount(prev => prev + 1);
      else setLocalInvalidCount(prev => prev + 1);
    }

    try {
      await onValidate(post.$id, isValid);
    } catch (error) {
      console.error('Error validating post:', error);
      // Revert optimistic update
      setLocalValidCount(validations?.validCount || 0);
      setLocalInvalidCount(validations?.invalidCount || 0);
      setLocalUserValidation(userValidation);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleValidate(true)}
        disabled={disabled || isSubmitting}
        className={`h-8 px-2.5 gap-1.5 ${
          localUserValidation?.isValid === true
            ? 'text-green-400 bg-green-500/10 hover:bg-green-500/20'
            : 'text-slate-400 hover:text-green-400 hover:bg-slate-800'
        }`}
      >
        {isSubmitting && localUserValidation?.isValid === true ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <CheckCircle className={`h-3.5 w-3.5 ${localUserValidation?.isValid === true ? 'fill-current' : ''}`} />
        )}
        <span className="text-xs font-medium">{localValidCount}</span>
      </Button>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleValidate(false)}
        disabled={disabled || isSubmitting}
        className={`h-8 px-2.5 gap-1.5 ${
          localUserValidation?.isValid === false
            ? 'text-red-400 bg-red-500/10 hover:bg-red-500/20'
            : 'text-slate-400 hover:text-red-400 hover:bg-slate-800'
        }`}
      >
        {isSubmitting && localUserValidation?.isValid === false ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <XCircle className={`h-3.5 w-3.5 ${localUserValidation?.isValid === false ? 'fill-current' : ''}`} />
        )}
        <span className="text-xs font-medium">{localInvalidCount}</span>
      </Button>
    </div>
  );
}
