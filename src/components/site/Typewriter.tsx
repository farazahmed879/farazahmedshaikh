"use client";

import { useEffect, useState } from "react";
import { useSiteSettings } from "./SiteSettings";

/** Types and deletes each phrase in turn, with a blinking block caret. */
export default function Typewriter({ words, className }: { words: string[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const typingMs = useSiteSettings().typingMs;

  useEffect(() => {
    if (!words.length) return;
    const word = words[index % words.length];
    // deleting runs a little over twice as fast as typing
    let delay = deleting ? Math.max(15, Math.round(typingMs * 0.45)) : typingMs;
    if (!deleting && text === word) delay = 1800;
    if (deleting && text === "") delay = 300;

    const t = setTimeout(() => {
      if (!deleting && text === word) setDeleting(true);
      else if (deleting && text === "") {
        setDeleting(false);
        setIndex((i) => (i + 1) % words.length);
      } else setText(word.slice(0, text.length + (deleting ? -1 : 1)));
    }, delay);
    return () => clearTimeout(t);
  }, [text, deleting, index, words, typingMs]);

  return (
    <span className={className}>
      {text}
      <span className="animate-blink ml-1 inline-block h-[0.9em] w-[0.5em] translate-y-[0.1em] bg-current" />
    </span>
  );
}
