"use client";

import { useEffect, useRef } from "react";

export default function GulirKeSini() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "start" });
  }, []);
  return <span ref={ref} aria-hidden className="block scroll-mt-24" />;
}
