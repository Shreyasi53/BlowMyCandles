import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const SLICE_START = Math.PI / 8; // 22.5 deg
const SLICE_LEN = Math.PI / 4; // 45 deg (1/8)
const MAIN_START = SLICE_START + SLICE_LEN;
const MAIN_LEN = Math.PI * 2 - SLICE_LEN;
const SLICE_MID = SLICE_START + SLICE_LEN / 2; // 45 deg (facing camera)

const CANDLE_POSITIONS = [
  [-0.24, 1.04, -0.28],
  [0.18, 1.04, -0.32],
  [-0.3, 1.04, 0.16],
];

const CANDLE_COLORS = ['#ffd6e4', '#d7f5e6', '#ebe2ff'];

const STRAWBERRIES = [
  [-0.08, 1.04, -0.06],
  [-0.36, 1.04, -0.04],
  [0.26, 1.04, -0.08],
];

function CutFaces({ radius, height, yCenter, startAngle, lenAngle, layers }) {
  // Creates the two flat interior cut faces of a wedge/cake at startAngle and startAngle + lenAngle
  const endAngle = startAngle + lenAngle;

  return (
    <group>
      {[startAngle, endAngle].map((angle, idx) => {
        const isStart = idx === 0;
        // Normal points outward from the cut face
        const rotY = angle + (isStart ? -Math.PI / 2 : Math.PI / 2);
        const cx = (radius / 2) * Math.sin(angle);
        const cz = (radius / 2) * Math.cos(angle);

        return (
          <group key={idx} position={[cx, yCenter, cz]} rotation={[0, rotY, 0]}>
            {layers.map((layer, lIdx) => (
              <mesh key={lIdx} position={[0, layer.yOffset, 0]}>
                <planeGeometry args={[radius, layer.height]} />
                <meshStandardMaterial color={layer.color} roughness={0.65} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

function IcingDrips({ radius, yTop, color, count, startAngle, lenAngle }) {
  const drips = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const angle = startAngle + t * lenAngle;
      // Skip drips right on the cut seam
      if (t < 0.04 || t > 0.96) continue;
      const len = 0.09 + ((Math.sin(angle * 7 + 1.1) + 1) * 0.065);
      arr.push({
        x: Math.sin(angle) * (radius - 0.005),
        z: Math.cos(angle) * (radius - 0.005),
        len,
      });
    }
    return arr;
  }, [radius, count, startAngle, lenAngle]);

  return (
    <group>
      {drips.map((d, i) => (
        <group key={i} position={[d.x, yTop - d.len / 2, d.z]}>
          <mesh>
            <cylinderGeometry args={[0.036, 0.032, d.len, 10]} />
            <meshStandardMaterial color={color} roughness={0.28} />
          </mesh>
          <mesh position={[0, -d.len / 2, 0]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color={color} roughness={0.28} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CreamDollops({ radius, y, count, startAngle, lenAngle }) {
  const dollops = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const angle = startAngle + t * lenAngle;
      arr.push([Math.sin(angle) * radius, y, Math.cos(angle) * radius]);
    }
    return arr;
  }, [radius, y, count, startAngle, lenAngle]);

  return (
    <group>
      {dollops.map((pos, i) => (
        <mesh key={i} position={pos} scale={[1, 0.78, 1]}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial color="#fffaf3" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function Strawberry({ position }) {
  return (
    <group position={position}>
      {/* Plump glossy berry */}
      <mesh position={[0, 0.065, 0]} scale={[1, 1.18, 1]}>
        <sphereGeometry args={[0.085, 14, 14]} />
        <meshStandardMaterial color="#ff4d79" roughness={0.22} />
      </mesh>
      {/* Green calyx leaves */}
      <mesh position={[0, 0.145, 0]} scale={[1.2, 0.35, 1.2]}>
        <cylinderGeometry args={[0.055, 0.02, 0.05, 6]} />
        <meshStandardMaterial color="#6bcb9b" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Sprinkles({ startAngle, lenAngle, y }) {
  const items = useMemo(() => {
    const palette = ['#fff9f0', '#b8f0d4', '#dcd0ff', '#ffe29a'];
    const arr = [];
    for (let i = 0; i < 14; i++) {
      const angle = startAngle + ((i + 0.4) / 14) * lenAngle;
      const r = 0.25 + ((i * 37) % 10) * 0.042;
      arr.push({
        pos: [Math.sin(angle) * r, y, Math.cos(angle) * r],
        rot: [0.1, angle + i, 0.2],
        color: palette[i % palette.length],
      });
    }
    return arr;
  }, [startAngle, lenAngle, y]);

  return (
    <group>
      {items.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={s.rot}>
          <capsuleGeometry args={[0.012, 0.036, 4, 8]} />
          <meshStandardMaterial color={s.color} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function SmokePuff({ basePosition, index, active }) {
  const meshRef = useRef();
  const progressRef = useRef(0);
  const wasActiveRef = useRef(false);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    if (active && !wasActiveRef.current) progressRef.current = 0;
    wasActiveRef.current = active;

    if (!active) {
      meshRef.current.visible = false;
      return;
    }

    progressRef.current += delta * 0.45;
    const t = progressRef.current;
    if (t >= 1) {
      meshRef.current.visible = false;
      return;
    }

    meshRef.current.visible = true;
    meshRef.current.position.set(
      basePosition[0] + Math.sin(t * 6 + index) * 0.06,
      basePosition[1] + 0.42 + t * 0.85,
      basePosition[2] + Math.cos(t * 5 + index) * 0.04
    );
    meshRef.current.scale.setScalar(0.04 + t * 0.12);
    meshRef.current.material.opacity = (1 - t) * 0.45;
  });

  return (
    <mesh ref={meshRef} visible={false}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshStandardMaterial color="#e5dce8" transparent opacity={0.4} depthWrite={false} />
    </mesh>
  );
}

function SmoothCandle({ position, color, index, lit, onBlow }) {
  const flameRef = useRef();
  const coreRef = useRef();
  const lightRef = useRef();

  useFrame(({ clock }) => {
    if (!lit) return;
    const t = clock.getElapsedTime() + index * 1.4;
    const flicker = 1 + Math.sin(t * 11) * 0.09 + Math.sin(t * 21) * 0.05;
    const sway = Math.sin(t * 7) * 0.012;

    if (flameRef.current) {
      flameRef.current.scale.set(0.045 * flicker, 0.1 * flicker, 0.045 * flicker);
      flameRef.current.position.set(position[0] + sway, position[1] + 0.44, position[2]);
    }
    if (coreRef.current) {
      coreRef.current.scale.set(0.022 * flicker, 0.06 * flicker, 0.022 * flicker);
      coreRef.current.position.set(position[0] + sway, position[1] + 0.42, position[2]);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 0.65 + Math.sin(t * 13) * 0.16;
    }
  });

  const handleClick = (e) => {
    e.stopPropagation();
    if (lit) onBlow();
  };

  return (
    <group
      onClick={handleClick}
      onPointerOver={() => {
        if (lit) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[position[0], position[1] + 0.17, position[2]]}>
        <cylinderGeometry args={[0.04, 0.042, 0.34, 16]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[position[0], position[1] + 0.36, position[2]]}>
        <cylinderGeometry args={[0.007, 0.007, 0.045, 8]} />
        <meshStandardMaterial color="#463244" />
      </mesh>

      {lit && (
        <>
          <mesh ref={flameRef} position={[position[0], position[1] + 0.44, position[2]]}>
            <sphereGeometry args={[1, 12, 12]} />
            <meshBasicMaterial color="#ff9f43" />
          </mesh>
          <mesh ref={coreRef} position={[position[0], position[1] + 0.42, position[2]]}>
            <sphereGeometry args={[1, 10, 10]} />
            <meshBasicMaterial color="#fff7c2" />
          </mesh>
          <pointLight
            ref={lightRef}
            position={[position[0], position[1] + 0.5, position[2]]}
            color="#ffd180"
            intensity={0.7}
            distance={2.6}
            decay={2}
          />
        </>
      )}

      <SmokePuff basePosition={position} index={index} active={!lit} />
    </group>
  );
}

function CakeSection({ startAngle, lenAngle, isSlice }) {
  const bottomLayers = useMemo(
    () => [
      { yOffset: -0.17, height: 0.18, color: '#f9d5e5' }, // Strawberry sponge
      { yOffset: 0.0, height: 0.16, color: '#fff9f2' }, // Whipped cream
      { yOffset: 0.17, height: 0.18, color: '#f9d5e5' }, // Strawberry sponge
    ],
    []
  );

  const topLayers = useMemo(
    () => [
      { yOffset: -0.13, height: 0.16, color: '#ffeccf' }, // Vanilla sponge
      { yOffset: 0.0, height: 0.1, color: '#ffc2d9' }, // Berry cream
      { yOffset: 0.13, height: 0.16, color: '#ffeccf' }, // Vanilla sponge
    ],
    []
  );

  return (
    <group>
      {/* Bottom Tier (r = 1.12, h = 0.52, yCenter = 0.28) */}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[1.12, 1.14, 0.52, 42, 1, false, startAngle, lenAngle]} />
        <meshStandardMaterial color="#f5e6ff" roughness={0.45} />
      </mesh>
      <CutFaces
        radius={1.12}
        height={0.52}
        yCenter={0.28}
        startAngle={startAngle}
        lenAngle={lenAngle}
        layers={bottomLayers}
      />
      {/* Bottom cream & mint rim */}
      <mesh position={[0, 0.54, 0]}>
        <cylinderGeometry args={[1.13, 1.13, 0.05, 42, 1, false, startAngle, lenAngle]} />
        <meshStandardMaterial color="#d7f5e6" roughness={0.3} />
      </mesh>
      <IcingDrips
        radius={1.13}
        yTop={0.52}
        color="#d7f5e6"
        count={isSlice ? 3 : 18}
        startAngle={startAngle}
        lenAngle={lenAngle}
      />
      <CreamDollops
        radius={1.15}
        y={0.05}
        count={isSlice ? 3 : 20}
        startAngle={startAngle}
        lenAngle={lenAngle}
      />

      {/* Top Tier (r = 0.78, h = 0.44, yCenter = 0.78) */}
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.78, 0.8, 0.44, 36, 1, false, startAngle, lenAngle]} />
        <meshStandardMaterial color="#fff4e6" roughness={0.45} />
      </mesh>
      <CutFaces
        radius={0.78}
        height={0.44}
        yCenter={0.78}
        startAngle={startAngle}
        lenAngle={lenAngle}
        layers={topLayers}
      />

      {/* Glossy Strawberry Pink Top Icing */}
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.79, 0.79, 0.07, 36, 1, false, startAngle, lenAngle]} />
        <meshStandardMaterial color="#ff9ebb" roughness={0.24} />
      </mesh>
      <IcingDrips
        radius={0.79}
        yTop={0.97}
        color="#ff9ebb"
        count={isSlice ? 3 : 15}
        startAngle={startAngle}
        lenAngle={lenAngle}
      />
      <CreamDollops
        radius={0.68}
        y={1.06}
        count={isSlice ? 2 : 12}
        startAngle={startAngle}
        lenAngle={lenAngle}
      />
      <Sprinkles startAngle={startAngle} lenAngle={lenAngle} y={1.045} />
    </group>
  );
}

function TastyCakeModel({ candlesLit, sliceOut, onBlow, onCakeClick }) {
  const sliceGroupRef = useRef();
  const slideRef = useRef(0);

  useFrame((_, delta) => {
    const target = sliceOut ? 1.15 : 0;
    slideRef.current = THREE.MathUtils.lerp(slideRef.current, target, Math.min(1, delta * 5.2));
    if (sliceGroupRef.current) {
      sliceGroupRef.current.position.set(
        Math.sin(SLICE_MID) * slideRef.current,
        0,
        Math.cos(SLICE_MID) * slideRef.current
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
    <group position={[-0.1, -0.46, -0.1]}>
      {/* Porcelain Cake Stand */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[1.4, 1.34, 0.08, 40]} />
        <meshStandardMaterial color="#ffffff" roughness={0.22} />
      </mesh>
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[1.43, 1.4, 0.03, 40]} />
        <meshStandardMaterial color="#f5d08a" roughness={0.3} metalness={0.35} />
      </mesh>

      {/* Small plate for the slid-out slice */}
      {sliceOut && (
        <group position={[Math.sin(SLICE_MID) * 1.65, -0.04, Math.cos(SLICE_MID) * 1.65]}>
          <mesh>
            <cylinderGeometry args={[0.64, 0.58, 0.06, 28]} />
            <meshStandardMaterial color="#ffffff" roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.035, 0]}>
            <cylinderGeometry args={[0.66, 0.64, 0.02, 28]} />
            <meshStandardMaterial color="#f5d08a" roughness={0.3} metalness={0.35} />
          </mesh>
        </group>
      )}

      {/* Main 7/8 Cake */}
      <group
        onClick={handleCakeBodyClick}
        onPointerOver={() => {
          if (!candlesLit) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <CakeSection startAngle={MAIN_START} lenAngle={MAIN_LEN} isSlice={false} />
      </group>

      {/* 1/8 Wedge Slice */}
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
        <CakeSection startAngle={SLICE_START} lenAngle={SLICE_LEN} isSlice />
      </group>

      {/* Glossy Strawberries on Top */}
      {STRAWBERRIES.map((pos, idx) => (
        <Strawberry key={idx} position={pos} />
      ))}

      {/* Candles */}
      {CANDLE_POSITIONS.map((pos, idx) => (
        <SmoothCandle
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

function ResponsiveCamera({ controlsRef }) {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    // Keep desktop (>= 1) at the exact current framing; pull back on narrow portrait phones
    const scale = aspect < 1 ? Math.min(1.65, 1 / Math.max(0.6, aspect)) : 1;
    const baseDist = 4.58; // sqrt(2.8^2 + 2.2^2 + 2.9^2)
    const dir = camera.position.clone().normalize();
    if (dir.lengthSq() === 0) dir.set(0.61, 0.48, 0.63).normalize();
    camera.position.copy(dir.multiplyScalar(baseDist * scale));
    camera.updateProjectionMatrix();
    controlsRef.current?.update();
  }, [size.width, size.height, camera, controlsRef]);

  return null;
}

export default function Cake3D({ candlesLit, sliceOut, onBlow, onCakeClick }) {
  const controlsRef = useRef();

  const handleWheel = (e) => {
    if (!controlsRef.current) return;
    if (e.deltaX !== 0) {
      const currentAzimuth = controlsRef.current.getAzimuthalAngle();
      controlsRef.current.setAzimuthalAngle(currentAzimuth + e.deltaX * 0.0045);
    }
    if (e.deltaY !== 0) {
      const currentPolar = controlsRef.current.getPolarAngle();
      const nextPolar = Math.max(0.01, Math.min(Math.PI - 0.01, currentPolar - e.deltaY * 0.0035));
      controlsRef.current.setPolarAngle(nextPolar);
    }
    controlsRef.current.update();
  };

  return (
    <div className="cake-canvas-stage" onWheel={handleWheel}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [2.8, 2.2, 2.9], fov: 38 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NoToneMapping }}
        style={{ background: 'transparent', width: '100%', height: '100%' }}
      >
        <ResponsiveCamera controlsRef={controlsRef} />
        <hemisphereLight args={['#ffffff', '#ffd8e6', 1.1]} />
        <ambientLight intensity={0.65} color="#fffaf5" />
        <directionalLight position={[4, 7, 4]} intensity={0.65} color="#ffffff" />
        <directionalLight position={[-4, 3, -3]} intensity={0.3} color="#ebe2ff" />

        <TastyCakeModel
          candlesLit={candlesLit}
          sliceOut={sliceOut}
          onBlow={onBlow}
          onCakeClick={onCakeClick}
        />

        <OrbitControls
          ref={controlsRef}
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.75}
          enableDamping
          dampingFactor={0.07}
          minPolarAngle={0}
          maxPolarAngle={Math.PI}
        />
      </Canvas>
    </div>
  );
}
