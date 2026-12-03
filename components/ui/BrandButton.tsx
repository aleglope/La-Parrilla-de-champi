"use client";

import type { ReactNode, Ref } from "react";
import { Button, ButtonLink, type ButtonProps, type ButtonLinkProps } from "@/components/ui/Button";

interface BrandButtonStyleProps {
  children: ReactNode;
  className?: string;
  withGlow?: boolean;
  size?: "default" | "compact";
}

type BrandButtonProps = BrandButtonStyleProps & (
  | (Omit<ButtonProps, keyof BrandButtonStyleProps | "variant"> & { href?: never; buttonRef?: Ref<HTMLButtonElement> })
  | (Omit<ButtonLinkProps, keyof BrandButtonStyleProps | "variant"> & { buttonRef?: never })
);

// Base del botón: neumorphism en reposo, glow azul en hover, inset en active,
// sliding line (::before) y máscara interior glass (::after).
const brandBtnClasses = [
  "brand-btn font-heading",
  "relative z-[1] flex w-full cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap rounded-[30em] border border-white/10 bg-transparent py-0 font-bold text-white no-underline disabled:pointer-events-none disabled:opacity-50",
  // Neumorphism para tema oscuro + transiciones
  "[box-shadow:6px_6px_12px_#1a2324,-6px_-6px_12px_#364647]",
  "[transition:box-shadow_0.3s_ease,transform_0.1s_ease]",
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flame-blue-bright",
  "motion-reduce:transition-none motion-reduce:hover:transform-none motion-reduce:active:transform-none motion-reduce:before:transition-none",
  // Hover: glow azul #1789C0 + elevación
  "hover:[box-shadow:0_0_20px_#1789c0,0_0_40px_rgba(23,137,192,0.4)]",
  "hover:[transform:translateY(-2px)]",
  // Active: sombras inset + scale
  "active:[box-shadow:inset_4px_4px_12px_#1a2324,inset_-4px_-4px_12px_#364647]",
  "active:[transform:scale(0.98)]",
  // Sliding line background effect (::before)
  "before:pointer-events-none before:absolute before:left-[-100%] before:top-0 before:z-[5] before:h-full before:w-full before:rounded-[30em] before:content-['']",
  "before:[background:linear-gradient(120deg,transparent,rgba(23,137,192,0.4),transparent)]",
  "before:[transition:all_0.6s_ease]",
  "hover:before:left-full",
  // Inner mask glass (::after) - ESTE ES EL FONDO
  "after:pointer-events-none after:absolute after:inset-[2px] after:z-[-1] after:rounded-[30em] after:bg-[rgba(40,52,53,0.6)] after:content-['']",
  "after:[backdrop-filter:blur(8px)]",
].join(" ");

const sizeClasses = {
  default: "h-[3em] min-w-[9em] px-[1.5em] text-[15px]",
  compact: "h-11 min-w-[44px] px-3 text-sm",
};

// Borde de luz animado (withGlow): gradiente cónico rotando 3s (keyframe rotate
// registrado en tailwind.config.ts, animación brand-rotate).
const dotsBorderClasses = [
  "dots_border",
  "pointer-events-none absolute left-1/2 top-1/2 z-[-2] h-[calc(100%+4px)] w-[calc(100%+4px)] rounded-[30em] bg-transparent",
  "[transform:translate(-50%,-50%)]",
  "before:absolute before:left-1/2 before:top-1/2 before:z-[-1] before:h-[200%] before:w-[200%] before:animate-brand-rotate motion-reduce:before:animate-none before:content-['']",
  "before:[background:conic-gradient(from_0deg,transparent_0%,transparent_80%,rgba(255,255,255,0.8)_100%)]",
  "before:[transform:translate(-50%,-50%)_rotate(0deg)]",
].join(" ");

const BrandButton = ({
  children,
  className,
  buttonRef,
  size = "default",
  withGlow = size === "default",
  ...props
}: BrandButtonProps) => {
  const controlClasses = `${brandBtnClasses} ${sizeClasses[size]}`;
  const content = (
    <>
      {withGlow && <span aria-hidden="true" className={dotsBorderClasses} />}
      <span className="btn-content relative z-10">{children}</span>
    </>
  );

  return (
    <div className={`inline-block${className ? ` ${className}` : ""}`}>
      {props.href !== undefined ? (
        <ButtonLink {...props} variant="unstyled" className={controlClasses}>{content}</ButtonLink>
      ) : (
        <Button {...props} ref={buttonRef} variant="unstyled" className={controlClasses}>{content}</Button>
      )}
    </div>
  );
};

export default BrandButton;
