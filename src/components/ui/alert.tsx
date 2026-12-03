import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground",
  {
    variants: {
      variant: {
        default: "bg-background text-foreground",
        destructive: "border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive",
        success: "border-emerald-500/35 bg-emerald-50 text-emerald-950 [&>svg]:text-emerald-600 dark:border-emerald-400/30 dark:bg-emerald-950/50 dark:text-emerald-50 dark:[&>svg]:text-emerald-400",
        error: "border-rose-500/35 bg-rose-50 text-rose-950 [&>svg]:text-rose-600 dark:border-rose-400/35 dark:bg-rose-950/50 dark:text-rose-50 dark:[&>svg]:text-rose-400",
        warning: "border-amber-500/35 bg-amber-50 text-amber-950 [&>svg]:text-amber-600 dark:border-amber-400/30 dark:bg-amber-950/50 dark:text-amber-50 dark:[&>svg]:text-amber-400",
        info: "border-violet-500/35 bg-violet-50 text-violet-950 [&>svg]:text-violet-600 dark:border-violet-400/30 dark:bg-violet-950/50 dark:text-violet-50 dark:[&>svg]:text-violet-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div ref={ref} role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
));
Alert.displayName = "Alert";

const AlertTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h5 ref={ref} className={cn("mb-1 font-medium leading-none tracking-tight", className)} {...props} />
  ),
);
AlertTitle.displayName = "AlertTitle";

const AlertDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("text-sm [&_p]:leading-relaxed", className)} {...props} />
  ),
);
AlertDescription.displayName = "AlertDescription";

export { Alert, AlertTitle, AlertDescription };
