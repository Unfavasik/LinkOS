import React from 'react';
import { AlertCircle } from 'lucide-react';

interface FormFieldErrorProps {
  message?: string | null;
  id?: string;
  className?: string;
}

export const FormFieldError: React.FC<FormFieldErrorProps> = ({ message, id, className = '' }) => {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className={`mt-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#FF3B30] ${className}`}
    >
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
};
