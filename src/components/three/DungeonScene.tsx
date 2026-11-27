"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Edges, Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";

function D20() {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.28;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.16;
  });

  return (
    <Float speed={1.4} rotationIntensity={0.35} floatIntensity={0.9} floatingRange={[-0.12, 0.12]}>
      <group ref={group}>
        <mesh castShadow>
          <icosahedronGeometry args={[1.25, 0]} />
          <meshStandardMaterial
            color="#d6a84f"
            metalness={0.82}
            roughness={0.24}
            flatShading
            emissive="#3a2408"
            emissiveIntensity={0.35}
          />
          <Edges color="#ffe9b8" threshold={12} />
        </mesh>

        <mesh scale={0.52}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#8b7cf6"
            emissive="#8b7cf6"
            emissiveIntensity={1.6}
            metalness={0.2}
            roughness={0.15}
            transparent
            opacity={0.92}
          />
        </mesh>

        <mesh rotation={[Math.PI / 2.4, 0.4, 0]}>
          <torusGeometry args={[1.85, 0.018, 12, 90]} />
          <meshStandardMaterial color="#f0d79a" emissive="#d6a84f" emissiveIntensity={0.7} metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh rotation={[Math.PI / 1.7, -0.5, 0.6]}>
          <torusGeometry args={[2.15, 0.012, 10, 90]} />
          <meshStandardMaterial color="#8b7cf6" emissive="#8b7cf6" emissiveIntensity={0.8} transparent opacity={0.7} />
        </mesh>
      </group>
    </Float>
  );
}

function RuneCircle() {
  return (
    <group position={[0, -1.85, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <ringGeometry args={[1.55, 1.62, 64]} />
        <meshBasicMaterial color="#d6a84f" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <ringGeometry args={[1.95, 1.98, 64]} />
        <meshBasicMaterial color="#8b7cf6" transparent opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.78, Math.sin(a) * 1.78, 0.002]}>
            <circleGeometry args={[0.035, 8]} />
            <meshBasicMaterial color="#f0d79a" transparent opacity={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}

export default function DungeonScene() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.35, 6.2], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      fallback={
        <div className="grid h-full w-full place-items-center text-4xl opacity-60">🎲</div>
      }
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#fff1cf" />
      <directionalLight position={[-5, -2, 3]} intensity={0.8} color="#8b7cf6" />
      <pointLight position={[0, 0, 3]} intensity={12} distance={8} color="#d6a84f" />
      <pointLight position={[-2, 1, -2]} intensity={8} distance={7} color="#8b7cf6" />

      <D20 />
      <RuneCircle />
      <Sparkles count={44} scale={[5, 4, 3]} size={2.4} speed={0.32} opacity={0.7} color="#f0d79a" />
      <Sparkles count={18} scale={[4, 3, 2]} size={1.6} speed={0.22} opacity={0.5} color="#b9a7ff" />
    </Canvas>
  );
}