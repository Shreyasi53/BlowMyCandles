import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const CANDLE_POSITIONS = [
  [-0.52, 1.14, -0.35],
  [0.12, 1.14, -0.62],
  [-0.52, 1.14, 0.42],
  [-0.12, 1.14, 0.05],
];

const CANDLE_COLORS = ['#c9f4e2', '#ffd1e3', '#e2d8ff', '#ffe6a7'];

function VoxelBatch({ voxels, size = 0.184 }) {
  const meshRef = useRef();

  const colorGroups = useMemo(() => {
    const map = new Map();
    for (const v of voxels) {
      if (!map.has(v.color)) map.set(v.color, []);
      map.get(v.color).push(v.pos);
    }
    return Array.from(map.entries());
  }, [voxels]);

  return (
    <group ref={meshRef}>
      {colorGroups.map(([color, positions]) => (
        <ColorInstances key={color} color={color} positions={positions} size={size} />
      ))}
    </group>
  );
}

function ColorInstances({ color, positions, size }) {
  const instRef = useRef();

  useEffect(() => {
    if (!instRef.current) return;
    const dummy = new THREE.Object3D();
    positions.forEach((pos, idx) => {
      dummy.position.set(pos[0], pos[1], pos[2]);
      dummy.updateMatrix();
      instRef.current.setMatrixAt(idx, dummy.matrix);
    });
    instRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <instancedMesh ref={instRef} args={[null, null, positions.length]} castShadow receiveShadow>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </instancedMesh>
  );
}

function PixelSmoke({ basePosition, index, active }) {
  const cubeRef = useRef();
  const progressRef = useRef(0);
  const wasActiveRef = useRef(false);

  useFrame((_, delta) => {
    if (!cubeRef.current) return;

    if (active && !wasActiveRef.current) {
      progressRef.current = 0;
    }
    wasActiveRef.current = active;

    if (!active) {
      cubeRef.current.visible = false;
      return;
    }

    progressRef.current += delta * 0.48;
    const t = progressRef.current;

    if (t >= 1) {
      cubeRef.current.visible = false;
      return;
    }

    cubeRef.current.visible = true;
    const stepX = Math.round(Math.sin(t * 7 + index) * 2) * 0.03;
    cubeRef.current.position.set(
      basePosition[0] + stepX,
      basePosition[1] + 0.56 + t * 0.95,
      basePosition[2]
    );
    const s = 0.09 + t * 0.11;
    cubeRef.current.scale.set(s, s, s);
    cubeRef.current.material.opacity = (1 - t) * 0.7;
  });

  return (
    <mesh ref={cubeRef} visible={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#d8cee8" transparent opacity={0.65} depthWrite={false} />
    </mesh>
  );
}

function VoxelCandle({ position, color, index, lit, onBlow }) {
  const flameGroupRef = useRef();
  const tipRef = useRef();
  const lightRef = useRef();

  useFrame(({ clock }) => {
    if (!lit) return;
    const t = clock.getElapsedTime() + index * 1.7;
    // Discrete pixel-like flicker steps
    const step = Math.floor(t * 10);
    const flickerY = 1 + (step % 3 === 0 ? 0.22 : step % 2 === 0 ? -0.08 : 0.08);
    const shiftX = step % 4 === 0 ? 0.015 : step % 4 === 2 ? -0.015 : 0;

    if (flameGroupRef.current) {
      flameGroupRef.current.scale.set(1, flickerY, 1);
      flameGroupRef.current.position.set(position[0] + shiftX, position[1] + 0.52, position[2]);
    }
    if (tipRef.current) {
      tipRef.current.position.y = 0.16 + (step % 2) * 0.03;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 0.85 + Math.sin(t * 14) * 0.22;
    }
  });

  const handleCandleClick = (e) => {
    e.stopPropagation();
    if (lit) onBlow();
  };

  return (
    <group
      onClick={handleCandleClick}
      onPointerOver={() => {
        if (lit) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Candle body */}
      <mesh position={[position[0], position[1] + 0.23, position[2]]} castShadow>
        <boxGeometry args={[0.14, 0.46, 0.14]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>

      {/* Pixel wick */}
      <mesh position={[position[0], position[1] + 0.49, position[2]]}>
        <boxGeometry args={[0.035, 0.07, 0.035]} />
        <meshStandardMaterial color="#2f223d" />
      </mesh>

      {/* Clear flickering pixel flame */}
      {lit && (
        <>
          <group ref={flameGroupRef} position={[position[0], position[1] + 0.52, position[2]]}>
            {/* Outer orange flame base */}
            <mesh position={[0, 0.05, 0]}>
              <boxGeometry args={[0.13, 0.12, 0.13]} />
              <meshBasicMaterial color="#ff8c24" />
            </mesh>
            {/* Bright yellow core */}
            <mesh position={[0, 0.07, 0]}>
              <boxGeometry args={[0.08, 0.12, 0.08]} />
              <meshBasicMaterial color="#fff394" />
            </mesh>
            {/* Top dancing pixel tip */}
            <mesh ref={tipRef} position={[0, 0.16, 0]}>
              <boxGeometry args={[0.06, 0.07, 0.06]} />
              <meshBasicMaterial color="#ffae42" />
            </mesh>
          </group>

          <pointLight
            ref={lightRef}
            position={[position[0], position[1] + 0.72, position[2]]}
            color="#ffbe6b"
            intensity={0.9}
            distance={3.2}
            decay={2}
          />
        </>
      )}

      {/* Pixel smoke cubes when blown out */}
      <PixelSmoke basePosition={position} index={index} active={!lit} />
      <PixelSmoke
        basePosition={[position[0] + 0.04, position[1] + 0.1, position[2] - 0.03]}
        index={index + 4}
        active={!lit}
      />
    </group>
  );
}

function buildWedgeCakeVoxels() {
  const main = [];
  const slice = [];
  const step = 0.19;

  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = -6; gz <= 6; gz++) {
      const dist = Math.sqrt(gx * gx + gz * gz);
      if (dist > 6.2) continue;

      let angle = Math.atan2(gz, gx);
      if (angle < 0) angle += Math.PI * 2;

      // 60-degree wedge slice (0 to PI/3)
      const isSlice = angle >= 0 && angle < Math.PI / 3;
      const target = isSlice ? slice : main;
      const isOuter = dist >= 5.15;

      const px = gx * step;
      const pz = gz * step;

      for (let gy = 0; gy <= 5; gy++) {
        const py = gy * step + 0.1;
        let color = '#fff3dc';

        if (gy <= 1) {
          // Bottom layer: lavender sponge inside, baby-pink frosting outside
          color = isOuter ? '#ffd1e3' : '#c7b8ff';
          if (isOuter && gy === 1 && (gx + gz) % 2 === 0) {
            color = '#c9f4e2'; // Mint drip accent
          }
        } else if (gy === 2) {
          // Middle cream filling inside, baby-pink frosting outside
          color = isOuter ? '#ffb3d1' : '#fff9f0';
        } else if (gy <= 4) {
          // Upper layer: warm cream sponge inside, baby-pink frosting outside
          color = isOuter ? '#ffd1e3' : '#ffe6a7';
        } else {
          // Top icing cap: baby pink with mint border & pixel sprinkles
          if (isOuter) {
            color = '#c9f4e2';
          } else if ((gx * 3 + gz * 5) % 7 === 0) {
            color = '#ffffff';
          } else if ((gx * 5 + gz * 2) % 9 === 0) {
            color = '#c7b8ff';
          } else {
            color = '#ffb3d1';
          }
        }

        target.push({ pos: [px, py, pz], color });
      }
    }
  }

  return { main, slice };
}

function VoxelCakeModel({ candlesLit, sliceOut, onBlow, onCakeClick }) {
  const { main, slice } = useMemo(() => buildWedgeCakeVoxels(), []);
  const sliceGroupRef = useRef();
  const slideRef = useRef(0);

  useFrame((_, delta) => {
    const target = sliceOut ? 0.92 : 0;
    slideRef.current = THREE.MathUtils.lerp(slideRef.current, target, Math.min(1, delta * 5.5));
    if (sliceGroupRef.current) {
      // Slide straight out along the 30-degree wedge bisector (cos(30°)=0.866, sin(30°)=0.5)
      sliceGroupRef.current.position.set(
        slideRef.current * 0.866,
        0,
        slideRef.current * 0.5
      );
    }
  });

  const handleCakeBodyClick = (e) => {
    e.stopPropagation();
    if (!candlesLit) {
      onCakeClick();
    }
  };

  return (
    <group position={[0, -0.52, 0]}>
      {/* Voxel Cake Plate */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[2.95, 0.1, 2.95]} />
        <meshStandardMaterial color="#fff9f0" roughness={0.45} />
      </mesh>
      <mesh position={[0, -0.12, 0]}>
        <boxGeometry args={[3.05, 0.06, 3.05]} />
        <meshStandardMaterial color="#2f223d" roughness={0.7} />
      </mesh>

      {/* Main Cake Body */}
      <group
        onClick={handleCakeBodyClick}
        onPointerOver={() => {
          if (!candlesLit) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <VoxelBatch voxels={main} />
      </group>

      {/* Removable Wedge Slice */}
      <group
        ref={sliceGroupRef}
        onClick={handleCakeBodyClick}
        onPointerOver={() => {
          if (!candlesLit) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <VoxelBatch voxels={slice} />
      </group>

      {/* Lit Voxel Candles */}
      {CANDLE_POSITIONS.map((pos, idx) => (
        <VoxelCandle
          key={idx}
          position={pos}
          color={CANDLE_COLORS[idx]}
          index={idx}
          lit={candlesLit}
          onBlow={onBlow}
        />
      ))}
    </group>
  );
}

export default function Cake3D({ candlesLit, sliceOut, onBlow, onCakeClick }) {
  return (
    <div className="cake-canvas-stage">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [2.55, 2.05, 2.75], fov: 38 }}
        gl={{ antialias: true }}
      >
        <ambientLight intensity={candlesLit ? 0.84 : 0.72} color="#fff7ef" />
        <directionalLight position={[4, 6, 4]} intensity={0.95} color="#ffffff" />
        <directionalLight position={[-3, 3, -3]} intensity={0.45} color="#ffd1e3" />

        <VoxelCakeModel
          candlesLit={candlesLit}
          sliceOut={sliceOut}
          onBlow={onBlow}
          onCakeClick={onCakeClick}
        />

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.85}
          enableDamping
          dampingFactor={0.07}
          minPolarAngle={Math.PI / 4.2}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
    </div>
  );
}
