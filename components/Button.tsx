'use client';

import { forwardRef, type Ref, type ReactElement } from 'react';

/**
 * Button - Reusable premium button component
 * 
 * Variants: default, primary, secondary, destructive, ghost, outline
 * Sizes: sm, md, lg
 * States: default, hover, active, disabled
 */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'destructive' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function ButtonFn({ className, variant = 'primary', size = 'md', asChild = false, ...props }: ButtonProps, ref: Ref<HTMLButtonElement>) {
    // Resolve variant styling keys
    const variantMap: Record<string, [string, string, string, string]> = {
      default: ['default', 'white', 'white/[0.10]', 'white'],
      primary: ['primary', 'amber', 'white/[0.08]', 'white'],
      secondary: ['secondary', 'white', 'white/[0.10]', 'white'],
      destructive: ['destructive', 'error', 'error', 'white'],
      ghost: ['ghost', 'transparent', 'transparent', 'white'],
      outline: ['outline', 'white', 'white/[0.10]', 'white'],
    };
    const variantEntry = variantMap[variant] || variantMap.default;
    const [variantKey, bgKey, borderKey, textKey] = variantEntry;

    // Resolve size styling keys
    const sizeMap: Record<string, [string, string, string]> = {
      sm: ['btn-sm', 'px-3 py-1.5 text-sm', ''],
      md: ['btn-md', 'px-4 py-2 text-sm', 'font-medium'],
      lg: ['btn-lg', 'px-6 py-2.5 text-sm', 'font-medium'],
    };
    const sizeEntry = sizeMap[size] || sizeMap.md;
    const [sizeKey, paddingKey, fontKey] = sizeEntry;

    return (
      <button
        ref={ref}
        className={`
          ${sizeKey} rounded-lg transition-colors
          ${bgKey} ${borderKey} ${textKey}
          hover:${borderKey}
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-amber/30
          focus-visible:ring-offset-2
          disabled:opacity-40
          disabled:cursor-not-allowed
          inline-flex
          items-center
          justify-center
          gap-2
        `}
        {...props}
      />
    );
  }
);

/** \`displayName\` for React DevTools and linting */
Button.displayName = 'Button';

/**
 * Button with icon only (for toolbar/sidebar use)
 */
export function IconButton({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: {
  className?: string;
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md';
  [key: string]: any;
}) {
  return (
    <Button variant={variant} size={size} className={className}>
      {props.children}
    </Button>
  );
}