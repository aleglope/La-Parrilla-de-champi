import { forwardRef, type ComponentPropsWithoutRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const focusClasses = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-blue-bright";
const baseClasses = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold no-underline transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50";

const variants = {
  primary: "bg-fire-red text-white hover:bg-fire-red-dark",
  secondary: "bg-charcoal-light text-ash-100 hover:bg-charcoal hover:text-white",
  accent: "bg-flame-blue text-white hover:bg-flame-blue-bright",
  danger: "bg-red-700 text-white hover:bg-red-600",
  success: "bg-green-700 text-white hover:bg-green-600",
  outline: "border border-flame-blue/30 text-flame-blue-bright hover:bg-flame-blue/10",
  ghost: "text-ash-300 hover:bg-white/10 hover:text-white",
  selection: "bg-charcoal-light text-ash-300 hover:bg-charcoal hover:text-white aria-pressed:bg-fire-red aria-pressed:text-white aria-pressed:hover:bg-fire-red-dark",
  tab: "rounded-none border-b-2 border-transparent text-ash-300 hover:text-white aria-pressed:border-fire-red aria-pressed:text-fire-red",
  status: "rounded-full bg-ash-500/20 text-ash-300 hover:bg-ash-500/30 aria-pressed:bg-green-500/20 aria-pressed:text-green-400 aria-pressed:hover:bg-green-500/30",
  unstyled: "",
};

const sizes = {
  default: "min-h-11 px-5 py-2 text-sm",
  compact: "min-h-9 px-3 py-1.5 text-sm",
  icon: "size-11 rounded-full p-0 text-xl",
};

interface ButtonStyleProps {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

function buttonClasses(variant: keyof typeof variants, size: keyof typeof sizes, className?: string) {
  if (variant === "unstyled") return cn(focusClasses, className);
  return cn(baseClasses, sizes[size], variants[variant], focusClasses, className);
}

export type ButtonProps = ComponentPropsWithoutRef<"button"> & ButtonStyleProps;
export type ButtonLinkProps = ComponentPropsWithoutRef<typeof Link> & ButtonStyleProps;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { type = "button", variant = "secondary", size = "default", className, ...props },
  ref,
) {
  return <button {...props} ref={ref} type={type} className={buttonClasses(variant, size, className)} />;
});

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant = "secondary", size = "default", className, ...props },
  ref,
) {
  return <Link {...props} ref={ref} className={buttonClasses(variant, size, className)} />;
});
