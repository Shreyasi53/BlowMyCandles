import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const STEP = 0.105;
const VOXEL_SIZE = 0.102;

const CANDLE_POSITIONS = [
  [-0.32, 1.16, -0.25],
  [0.05, 1.16, -0.38],
  [-0.36, 1.16, 0.24],
];

const CANDLE_COLORS = ['#c9f4e2', '#ffd1e3', '#e2d8ff'];

const STRAWBERRIES = [
  [-0.18, 1.16, -0.04],
  [-0.42, 1.16, 0.02],
  [0.24, 1.16, -0.18],
];

const SPRINKLES = [
  { pos: [-0.08, 1.15, 0.28], color: '#c9f4e2' },
  { pos: [-0.26, 1.15, -0.44], color: '#fff9f0' },
  { pos: [0.16, 1.15, -0.04], color: '#e2d8ff' },
  { pos: [-0.48, 1.15, -0.14], color: '#fff9f0' },
  { pos: [-0.14, 1.15, 0.44], color: '#ffe6a7' },
];

function ColorInstances({ color, positions }) {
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
    <instancedMesh ref={instRef} args={[null, null, positions.length]}>
      <boxGeometry args={[VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE]} />
      <meshLambertMaterial color={color} />
    </instancedMesh>
  );
}

function VoxelBatch({ voxels }) {
  const colorGroups = useMemo(() => {
    const map = new Map();
    for (const v of voxels) {
      if (!map.has(v.color)) map.set(v.color, []);
      map.get(v.color).push(v.pos);
    }
    return Array.from(map.entries());
  }, [voxels]);

  return (
    <group>
      {colorGroups.map(([color, positions]) => (
        <ColorInstances key={color} color={color} positions={positions} />
      ))}
    </group>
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

    progressRef.current += delta * 0.5;
    const t = progressRef.current;

    if (t >= 1) {
      cubeRef.current.visible = false;
      return;
    }

    cubeRef.current.visible = true;
    const stepX = Math.round(Math.sin(t * 7 + index) * 2) * 0.025;
    cubeRef.current.position.set(
      basePosition[0] + stepX,
      basePosition[1] + 0.44 + t * 0.85,
      basePosition[2]
    );
    const s = 0.075 + t * 0.09;
    cubeRef.current.scale.set(s, s, s);
    cubeRef.current.material.opacity = (1 - t) * 0.72;
  });

  return (
    <mesh ref={cubeRef} visible={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#cfc6dc" transparent opacity={0.7} depthWrite={false} />
    </mesh>
  );
}

function VoxelCandle({ position, color, index, lit, onBlow }) {
  const flameGroupRef = useRef();
  const tipRef = useRef();

  useFrame(({ clock }) => {
    if (!lit) return;
    const t = clock.getElapsedTime() + index * 1.7;
    const step = Math.floor(t * 10);
    const flickerY = 1 + (step % 3 === 0 ? 0.24 : step % 2 === 0 ? -0.08 : 0.08);
    const shiftX = step % 4 === 0 ? 0.012 : step % 4 === 2 ? -0.012 : 0;

    if (flameGroupRef.current) {
      flameGroupRef.current.scale.set(1, flickerY, 1);
      flameGroupRef.current.position.set(position[0] + shiftX, position[1] + 0.39, position[2]);
    }
    if (tipRef.current) {
      tipRef.current.position.y = 0.14 + (step % 2) * 0.03;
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
      {/* Candle stick */}
      <mesh position={[position[0], position[1] + 0.17, position[2]]}>
        <boxGeometry args={[0.1, 0.34, 0.1]} />
        <meshLambertMaterial color={color} />
      </mesh>

      {/* Pixel wick */}
      <mesh position={[position[0], position[1] + 0.365, position[2]]}>
        <boxGeometry args={[0.028, 0.055, 0.028]} />
        <meshBasicMaterial color="#2f223d" />
      </mesh>

      {/* Flickering pixel flame */}
      {lit && (
        <group ref={flameGroupRef} position={[position[0], position[1] + 0.39, position[2]]}>
          <mesh position={[0, 0.045, 0]}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshBasicMaterial color="#ff8c24" />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.065, 0.1, 0.065]} />
            <meshBasicMaterial color="#fff394" />
          </mesh>
          <mesh ref={tipRef} position={[0, 0.14, 0]}>
            <boxGeometry args={[0.05, 0.06, 0.05]} />
            <meshBasicMaterial color="#ffae42" />
          </mesh>
        </group>
      )}

      {/* Pixel smoke cubes */}
      <PixelSmoke basePosition={position} index={index} active={!lit} />
      <PixelSmoke
        basePosition={[position[0] + 0.03, position[1] + 0.08, position[2] - 0.02]}
        index={index + 4}
        active={!lit}
      />
    </group>
  );
}

function VoxelStrawberry({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.045, 0]}>
        <boxGeometry args={[0.12, 0.1, 0.12]} />
        <meshLambertMaterial color="#ff5c8a" />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <boxGeometry args={[0.08, 0.04, 0.08]} />
        <meshLambertMaterial color="#ff759c" />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[0.09, 0.035, 0.09]} />
        <meshLambertMaterial color="#7fdcb6" />
      </mesh>
    </group>
  );
}

function buildTwoTierCakeVoxels() {
  const main = [];
  const slice = [];

  for (let gx = -11; gx <= 11; gx++) {
    for (let gz = -11; gz <= 11; gz++) {
      const dist = Math.sqrt(gx * gx + gz * gz);
      if (dist > 10.3) continue;

      let angle = Math.atan2(gz, gx);
      if (angle < 0) angle += Math.PI * 2;

      // Narrow ~1/8 wedge (45 deg) facing the viewer (22.5 deg to 67.5 deg)
      const isSlice = angle >= Math.PI / 8 && angle < (3 * Math.PI) / 8;
      const target = isSlice ? slice : main;

      const px = gx * STEP;
      const pz = gz * STEP;

      // Bottom tier (gy 0..5)
      const isBottomOuter = dist >= 9.15;
      const bottomDrip = Math.sin(angle * 7 + 0.4) > 0.15;

      for (let gy = 0; gy <= 5; gy++) {
        const py = gy * STEP + 0.06;
        let color;

        if (isBottomOuter) {
          if (gy === 5) {
            color = '#c9f4e2'; // Mint top rim
          } else if (gy === 4 && bottomDrip) {
            color = '#c9f4e2'; // Uneven mint drip
          } else {
            color = '#e2d8ff'; // Solid pastel lavender side
          }
        } else {
          // Inner cream & lavender layers visible when slice slides out
          if (gy === 2 || gy === 5) {
            color = '#fff9f0'; // Cream filling
          } else if (gy === 3 || gy === 4) {
            color = '#ffd1e3'; // Baby pink sponge
          } else {
            color = '#d5c7ff'; // Lavender sponge
          }
        }

        target.push({ pos: [px, py, pz], color });
      }

      // Top tier (smaller round tier, dist <= 7.2, gy 6..10)
      if (dist <= 7.2) {
        const isTopOuter = dist >= 6.1;
        const drip1 = Math.sin(angle * 6 + 1.2) > -0.15;
        const drip2 = Math.sin(angle * 10 + 0.5) > 0.45;

        for (let gy = 6; gy <= 10; gy++) {
          const py = gy * STEP + 0.06;
          let color;

          if (gy === 10) {
            color = '#ffa6ca'; // Solid baby-pink top icing
          } else if (isTopOuter) {
            if (gy === 9 && drip1) {
              color = '#ffa6ca'; // Uneven pink drip
            } else if (gy === 8 && drip2) {
              color = '#ffa6ca'; // Deeper pink drip
            } else {
              color = '#fff6e8'; // Soft cream side
            }
          } else {
            // Inner cream & sponge layers
            if (gy === 8) {
              color = '#ffd1e3'; // Pink cream layer
            } else {
              color = '#fff9f0'; // Cream sponge
            }
          }

          target.push({ pos: [px, py, pz], color });
        }
      }
    }
  }

  return { main, slice };
}

function VoxelCakeModel({ candlesLit, sliceOut, onBlow, onCakeClick }) {
  const { main, slice } = useMemo(() => buildTwoTierCakeVoxels(), []);
  const sliceGroupRef = useRef();
  const slideRef = useRef(0);

  useFrame((_, delta) => {
    const target = sliceOut ? 1.05 : 0;
    slideRef.current = THREE.MathUtils.lerp(slideRef.current, target, Math.min(1, delta * 5.5));
    if (sliceGroupRef.current) {
      // Slide out along 45 deg (cos(45)=0.707, sin(45)=0.707) toward the viewer
      sliceGroupRef.current.position.set(
        slideRef.current * 0.707,
        0,
        slideRef.current * 0.707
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
    <group position={[-0.12, -0.5, -0.12]}>
      {/* Main Round Voxel Plate */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[1.38, 1.32, 0.08, 24]} />
        <meshLambertMaterial color="#fff9f0" />
      </mesh>
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[1.42, 1.38, 0.04, 24]} />
        <meshLambertMaterial color="#d9cbe0" />
      </mesh>

      {/* Small plate for the slid-out slice */}
      {sliceOut && (
        <group position={[1.15, -0.04, 1.15]}>
          <mesh>
            <cylinderGeometry args={[0.56, 0.52, 0.07, 18]} />
            <meshLambertMaterial color="#fff9f0" />
          </mesh>
          <mesh position={[0, -0.045, 0]}>
            <cylinderGeometry args={[0.59, 0.56, 0.03, 18]} />
            <meshLambertMaterial color="#d9cbe0" />
          </mesh>
        </group>
      )}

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

      {/* Narrow 1/8 Wedge Slice */}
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

      {/* Voxel Strawberries on top */}
      {STRAWBERRIES.map((pos, idx) => (
        <VoxelStrawberry key={idx} position={pos} />
      ))}

      {/* A few pastel sprinkles */}
      {SPRINKLES.map((s, idx) => (
        <mesh key={idx} position={s.pos}>
          <boxGeometry args={[0.07, 0.025, 0.035]} />
          <meshLambertMaterial color={s.color} />
        </mesh>
      ))}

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
        camera={{ position: [3.25, 2.55, 3.55], fov: 36 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NoToneMapping }}
        style={{ background: 'transparent' }}
      >
        <hemisphereLight args={['#ffffff', '#ffd1e3', 1.15]} />
        <ambientLight intensity={0.7} color="#ffffff" />
        <directionalLight position={[4, 7, 5]} intensity={0.45} color="#fff9f0" />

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
          autoRotateSpeed={0.75}
          enableDamping
          dampingFactor={0.07}
          minPolarAngle={Math.PI / 4.2}
          maxPolarAngle={Math.PI / 2.1}
        />
      </Canvas>
    </div>
  );
}
