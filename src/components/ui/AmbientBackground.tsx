"use client";

import { motion, useReducedMotion } from "framer-motion";

const PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const x = (i * 37 + 11) % 100;
  const y = (i * 53 + 17) % 100;
  const size = 1 + ((i * 7) % 3);
  const delay = (i % 9) * 0.7;
  const duration = 9 + (i % 6) * 2;
  return { x, y, size, delay, duration };
});

/** Fixed atmospheric layer: aurora blobs, arcane grid, drifting motes. */
export default function AmbientBackground() {
  const reduce = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(1200px_700px_at_10%_-10%,rgba(139,124,246,0.16),transparent_60%),radial-gradient(900px_600px_at_95%_0%,rgba(214,168,79,0.12),transparent_55%),radial-gradient(900px_800px_at_50%_115%,rgba(179,64,63,0.1),transparent_60%)]" />

      <motion.div
        className="absolute -left-24 top-10 h-[26rem] w-[26rem] rounded-full bg-[#8b7cf6]/10 blur-[90px]"
        animate={reduce ? undefined : { x: [0, 60, 20, 0], y: [0, 30, 70, 0], scale: [1, 1.15, 0.95, 1] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -right-20 top-1/3 h-[22rem] w-[22rem] rounded-full bg-[#d6a84f]/10 blur-[90px]"
        animate={reduce ? undefined : { x: [0, -50, -10, 0], y: [0, 40, -20, 0], scale: [1, 0.9, 1.1, 1] }}
        transition={{ duration: 32, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-0 left-1/3 h-[20rem] w-[30rem] rounded-full bg-[#b3403f]/8 blur-[100px]"
        animate={reduce ? undefined : { x: [0, 40, -30, 0], opacity: [0.6, 1, 0.7, 0.6] }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
      />

      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(214,168,79,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(214,168,79,0.12) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse at 50% 40%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 40%, black 20%, transparent 75%)",
        }}
      />

      {!reduce &&
        PARTICLES.map((p, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full bg-gold-soft/70"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.size,
              height: p.size,
              boxShadow: "0 0 8px 2px rgba(240,215,154,0.35)",
            }}
            animate={{ y: [0, -26, 0], opacity: [0.15, 0.8, 0.15] }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(7,6,12,0.75)_100%)]" />
    </div>
  );
}