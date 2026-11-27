"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Combatant, GameState, Vec } from "@/lib/rules/types";

interface Props {
  state: GameState;
  reachable: Map<string, number>;
  attackable: Set<string>;
  onTileClick: (p: Vec) => void;
  disabled?: boolean;
}

const TILE_COLORS = {
  floorA: "#191527",
  floorB: "#1e1930",
  wall: "#2c2544",
  wallTop: "#3a3158",
  door: "#a86a22",
  void: "#05040a",
  unexplored: "#05040a",
};

export default function GameCanvas({
  state,
  reachable,
  attackable,
  onTileClick,
  disabled,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<Vec | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: r.width, h: r.height });
    });
    ro.observe(el);
    const r = el.getBoundingClientRect();
    setSize({ w: r.width, h: r.height });
    return () => ro.disconnect();
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.w === 0 || size.h === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(size.w * dpr) || canvas.height !== Math.round(size.h * dpr)) {
      canvas.width = Math.round(size.w * dpr);
      canvas.height = Math.round(size.h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);

    const { map } = state;
    const cell = Math.min(size.w / map.width, size.h / map.height);
    const ox = (size.w - cell * map.width) / 2;
    const oy = (size.h - cell * map.height) / 2;
    const explored = new Set(map.explored);
    const hero = state.party[0];
    const activeId = state.order[state.turnIndex];

    ctx.fillStyle = TILE_COLORS.void;
    ctx.fillRect(0, 0, size.w, size.h);

    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const i = y * map.width + x;
        const px = ox + x * cell;
        const py = oy + y * cell;
        const seen = explored.has(i);
        const tile = map.tiles[i];

        if (!seen) {
          ctx.fillStyle = TILE_COLORS.unexplored;
          ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
          continue;
        }

        if (tile === "wall") {
          ctx.fillStyle = TILE_COLORS.wall;
          ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
          ctx.fillStyle = TILE_COLORS.wallTop;
          ctx.fillRect(px, py, cell + 0.5, Math.max(1, cell * 0.12));
        } else if (tile === "door") {
          ctx.fillStyle = TILE_COLORS.door;
          ctx.fillRect(px + cell * 0.08, py + cell * 0.08, cell * 0.84, cell * 0.84);
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.fillRect(px + cell * 0.44, py + cell * 0.08, cell * 0.12, cell * 0.84);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? TILE_COLORS.floorA : TILE_COLORS.floorB;
          ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        }

        const k = `${x},${y}`;
        if (reachable.has(k) && !disabled) {
          ctx.fillStyle = "rgba(96, 165, 250, 0.13)";
          ctx.fillRect(px, py, cell, cell);
          ctx.strokeStyle = "rgba(96, 165, 250, 0.22)";
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
        }
        if (attackable.has(k)) {
          ctx.fillStyle = "rgba(179, 64, 63, 0.16)";
          ctx.fillRect(px, py, cell, cell);
        }
      }
    }

    // Grid
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= map.width; x++) {
      ctx.beginPath();
      ctx.moveTo(ox + x * cell, oy);
      ctx.lineTo(ox + x * cell, oy + map.height * cell);
      ctx.stroke();
    }
    for (let y = 0; y <= map.height; y++) {
      ctx.beginPath();
      ctx.moveTo(ox, oy + y * cell);
      ctx.lineTo(ox + map.width * cell, oy + y * cell);
      ctx.stroke();
    }

    if (hover && !disabled) {
      ctx.strokeStyle = "rgba(214, 168, 79, 0.85)";
      ctx.lineWidth = 2;
      ctx.strokeRect(ox + hover.x * cell + 1, oy + hover.y * cell + 1, cell - 2, cell - 2);
    }

    const drawToken = (c: Combatant) => {
      if (c.hp <= 0) return;
      const cx = ox + c.pos.x * cell + cell / 2;
      const cy = oy + c.pos.y * cell + cell / 2;
      const r = cell * 0.34;
      const isHero = c.kind === "hero";
      const isActive = c.id === activeId && state.phase === "combat";

      if (isActive) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(214, 168, 79, 0.18)";
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(cx, cy + 1.5, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = isHero ? "#2b2415" : "#2a1620";
      ctx.fill();
      ctx.lineWidth = isHero ? 2.2 : 1.4;
      ctx.strokeStyle = isHero ? "#d6a84f" : "#b3403f";
      ctx.stroke();

      ctx.font = `${Math.max(11, cell * 0.4)}px "Apple Color Emoji", "Segoe UI Emoji", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.sprite, cx, cy + 1);

      // HP bar
      const bw = cell * 0.62;
      const bh = Math.max(3, cell * 0.07);
      const bx = cx - bw / 2;
      const by = cy + r + 3;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = isHero ? "#5ec394" : "#d4554f";
      ctx.fillRect(bx, by, bw * Math.max(0, c.hp / c.maxHp), bh);

      if (cell >= 30) {
        ctx.font = `600 ${Math.max(8, cell * 0.16)}px ui-sans-serif, system-ui`;
        ctx.fillStyle = "rgba(232,227,242,0.75)";
        ctx.fillText(c.name.slice(0, 12), cx, by + bh + cell * 0.14);
      }
    };

    [...state.monsters, ...state.party].forEach(drawToken);

    if (state.phase === "defeat") {
      ctx.fillStyle = "rgba(7, 6, 12, 0.72)";
      ctx.fillRect(0, 0, size.w, size.h);
      ctx.fillStyle = "#f0a9a7";
      ctx.font = `600 ${Math.max(16, size.w * 0.035)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("The party has fallen", size.w / 2, size.h / 2);
    }
  }, [state, reachable, attackable, hover, size, disabled]);

  useEffect(() => {
    draw();
  }, [draw]);

  const toTile = (clientX: number, clientY: number): Vec | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    const cell = Math.min(r.width / state.map.width, r.height / state.map.height);
    const ox = (r.width - cell * state.map.width) / 2;
    const oy = (r.height - cell * state.map.height) / 2;
    const x = Math.floor((clientX - r.left - ox) / cell);
    const y = Math.floor((clientY - r.top - oy) / cell);
    if (x < 0 || y < 0 || x >= state.map.width || y >= state.map.height) return null;
    return { x, y };
  };

  return (
    <div
      ref={wrapRef}
      className="relative w-full overflow-hidden rounded-xl border border-edge bg-[#05040a]"
      style={{ aspectRatio: `${state.map.width} / ${state.map.height}` }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{ cursor: disabled ? "not-allowed" : "crosshair" }}
        onMouseMove={(e) => setHover(toTile(e.clientX, e.clientY))}
        onMouseLeave={() => setHover(null)}
        onClick={(e) => {
          if (disabled) return;
          const p = toTile(e.clientX, e.clientY);
          if (p) onTileClick(p);
        }}
      />
      <div className="pointer-events-none absolute left-2 top-2 flex gap-1">
        <span className="rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#8f85ad]">
          {state.map.width}×{state.map.height}
        </span>
        {state.phase === "combat" && (
          <span className="rounded bg-blood/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#f0a9a7]">
            Round {state.encounter?.round ?? 1}
          </span>
        )}
      </div>
    </div>
  );
}