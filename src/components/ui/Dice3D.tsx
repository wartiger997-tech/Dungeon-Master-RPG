"use client";

import { motion, useReducedMotion } from "framer-motion";
import GameIcon from "./GameIcon";

export default function Dice3D({ size = 44 }: { size?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
      animate={reduce ? undefined : { rotate: [0, 7, -5, 0], y: [0, -3, 0] }}
      transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      whileHover={reduce ? undefined : { scale: 1.12, rotate: 8 }}
    >
      <span className="absolute inset-0 rounded-full bg-gold/20 blur-xl" />
      <GameIcon name="d20" size={size} className="relative drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)]" />
    </motion.div>
  );
}