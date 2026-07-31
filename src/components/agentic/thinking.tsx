import { useEffect, useState } from "react";

const LINES = [
  "Booting reasoning core",
  "Weighing context",
  "Selecting tools",
  "Composing answer",
];

export function Thinking() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % LINES.length), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="enter-up flex items-center gap-2.5">
      <span className="flex items-end gap-[3px]">
        {[0, 1, 2, 3].map((b) => (
          <span
            key={b}
            className="eq-bar w-[3px] rounded-full bg-indigo-400"
            style={{ animationDelay: `${b * 110}ms` }}
          />
        ))}
      </span>
      <span className="shimmer-text font-mono text-[11px] uppercase tracking-[0.16em]">
        {LINES[i]}
      </span>
    </div>
  );
}
