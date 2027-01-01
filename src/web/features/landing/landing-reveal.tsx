import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function LandingReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const shouldReveal = () => {
      const rect = node.getBoundingClientRect();
      return rect.bottom <= 0 || (rect.top < window.innerHeight * 0.92 && rect.bottom > 0);
    };

    if (shouldReveal()) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting || shouldReveal()) {
          setVisible(true);
          observer.disconnect();
          window.removeEventListener("scroll", onScroll);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );
    const onScroll = () => {
      if (shouldReveal()) {
        setVisible(true);
        observer.disconnect();
        window.removeEventListener("scroll", onScroll);
      }
    };
    observer.observe(node);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn("landing-reveal", visible && "is-in", className)}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
