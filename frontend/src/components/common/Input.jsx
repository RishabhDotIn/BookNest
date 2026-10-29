import React, { useState } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Eye, EyeOff } from 'lucide-react';

export const Input = React.forwardRef(
  (
    {
      label,
      error,
      helperText,
      icon: Icon,
      type = 'text',
      rightElement,
      showPasswordToggle = false,
      className,
      id,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = id || (label ? label.toLowerCase().replace(/[^a-z0-9]/g, '-') : undefined);

    const isPasswordField = type === 'password' || showPasswordToggle;
    const effectiveType = isPasswordField ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-[11px] font-semibold text-gray-700 uppercase tracking-wider select-none"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {Icon && (
            <div className="absolute left-3 text-gray-400 pointer-events-none flex items-center">
              <Icon className="w-4 h-4" />
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            type={effectiveType}
            className={twMerge(
              clsx(
                'w-full bg-white text-gray-900 text-xs sm:text-sm rounded-xl px-3.5 py-2.5 transition-all duration-150',
                'border border-gray-200 placeholder:text-gray-400',
                'focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10',
                'disabled:opacity-50 disabled:bg-gray-100',
                Icon && 'pl-9.5',
                (isPasswordField || rightElement) && 'pr-10',
                error && 'border-red-500 focus:border-red-500 focus:ring-red-500/15',
                className
              )
            )}
            {...props}
          />
          {isPasswordField && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 p-1 text-gray-400 hover:text-gray-700 transition-colors rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
          {!isPasswordField && rightElement && (
            <div className="absolute right-3 flex items-center">{rightElement}</div>
          )}
        </div>
        {error && <span className="text-[11px] text-red-600 font-medium mt-0.5">{error}</span>}
        {helperText && !error && (
          <span className="text-[11px] text-gray-500">{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
