import type { Variants } from "framer-motion";

type Props = {
  children: React.ReactNode;
  className?: string;
  /** Seconds before the animation starts (kept from the old API). */
  delay?: number;
  /** Any AOS animation name, e.g. "fade-up", "fade-right", "flip-left", "zoom-in". */
  aos?: string;
  as?: "div" | "li" | "section" | "article";
};

/** Animates its children into view once, when scrolled into the viewport — powered by AOS (see AosInit). */
export default function Reveal({ children, className, delay = 0, aos = "fade-up", as: Tag = "div" }: Props) {
  return (
    <Tag className={className} data-aos={aos} data-aos-delay={delay ? Math.round(delay * 1000) : undefined}>
      {children}
    </Tag>
  );
}

export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};
