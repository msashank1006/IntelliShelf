import type { HTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

export type ContainerSize = 'md' | 'lg' | 'xl'

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  size?: ContainerSize
}

const SIZE_CLASSES: Record<ContainerSize, string> = {
  md: 'max-w-4xl',
  lg: 'max-w-6xl',
  xl: 'max-w-7xl',
}

/**
 * Centered responsive horizontal layout wrapper.
 */
export function Container({ size = 'lg', className, children, ...props }: ContainerProps) {
  return (
    <div
      className={cn('mx-auto w-full px-4 sm:px-6 lg:px-8', SIZE_CLASSES[size], className)}
      {...props}
    >
      {children}
    </div>
  )
}
