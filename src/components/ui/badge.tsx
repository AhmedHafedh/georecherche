import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
        outline: 'text-foreground',
        pdf: 'border-red-200 bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
        ppt: 'border-orange-200 bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
        doc: 'border-blue-200 bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
        xls: 'border-green-200 bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800',
        geo: 'border-geo-200 bg-geo-100 text-geo-800 dark:bg-geo-950 dark:text-geo-300 dark:border-geo-800',
        mineral: 'border-mineral-200 bg-mineral-100 text-mineral-800 dark:bg-mineral-950 dark:text-mineral-300 dark:border-mineral-800',
        earth: 'border-earth-200 bg-earth-100 text-earth-800 dark:bg-earth-950 dark:text-earth-300 dark:border-earth-800',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
