import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere, Plane, Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { PointerLockControls as PointerLockControlsImpl } from 'three-stdlib';

interface FloatingObjectProps {
  position: [number, number, number];
  color: string;
  speed: number;
}

const FloatingObject: React.FC<FloatingObjectProps> = ({ position, color, speed }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * speed) * 0.3;
      meshRef.current.rotation.y = Math.cos(state.clock.elapsedTime * speed) * 0.3;
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * speed * 2) * 0.2;
    }
  });

  return (
    <Box ref={meshRef} position={position} args={[0.5, 0.5, 0.5]}>
      <meshStandardMaterial color={color} />
    </Box>
  );
};

interface Model3DProps {
  url: string;
  position?: [number, number, number];
  scale?: number;
}

const Model3D: React.FC<Model3DProps> = ({ url, position = [0, 0, 0], scale = 1 }) => {
  if (!url || url.trim() === '') {
    console.warn('Model3D: No URL provided');
    return null;
  }

  try {
    const { scene } = useGLTF(url);
    const clonedScene = useMemo(() => scene.clone(), [scene]);
    
    return <primitive object={clonedScene} position={position} scale={scale} />;
  } catch (error) {
    console.error('Error loading model:', error);
    return null;
  }
};

interface FirstPersonControlsProps {
  enabled: boolean;
}

const FirstPersonControls: React.FC<FirstPersonControlsProps> = ({ enabled }) => {
  const { camera, gl } = useThree();
  const controlsRef = useRef<PointerLockControlsImpl>(null);
  const moveState = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!enabled) return;

    const controls = new PointerLockControlsImpl(camera, gl.domElement);
    controlsRef.current = controls;

    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
          moveState.current.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          moveState.current.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          moveState.current.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          moveState.current.right = true;
          break;
        case 'Space':
          moveState.current.up = true;
          event.preventDefault();
          break;
        case 'ShiftLeft':
          moveState.current.down = true;
          break;
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
          moveState.current.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          moveState.current.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          moveState.current.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          moveState.current.right = false;
          break;
        case 'Space':
          moveState.current.up = false;
          break;
        case 'ShiftLeft':
          moveState.current.down = false;
          break;
      }
    };

    const handleClick = () => {
      controls.lock();
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    gl.domElement.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      gl.domElement.removeEventListener('click', handleClick);
      controls.dispose();
    };
  }, [camera, gl, enabled]);

  useFrame((state, delta) => {
    if (!enabled || !controlsRef.current?.isLocked) return;

    const speed = 5.0;
    velocity.current.x -= velocity.current.x * 10.0 * delta;
    velocity.current.z -= velocity.current.z * 10.0 * delta;
    velocity.current.y -= velocity.current.y * 10.0 * delta;

    direction.current.z = Number(moveState.current.forward) - Number(moveState.current.backward);
    direction.current.x = Number(moveState.current.right) - Number(moveState.current.left);
    direction.current.y = Number(moveState.current.up) - Number(moveState.current.down);
    direction.current.normalize();

    if (moveState.current.forward || moveState.current.backward)
      velocity.current.z -= direction.current.z * speed * delta;
    if (moveState.current.left || moveState.current.right)
      velocity.current.x -= direction.current.x * speed * delta;
    if (moveState.current.up || moveState.current.down)
      velocity.current.y += direction.current.y * speed * delta;

    controlsRef.current.moveRight(-velocity.current.x * delta);
    controlsRef.current.moveForward(-velocity.current.z * delta);
    camera.position.y += velocity.current.y * delta;

    // Keep camera within room bounds
    camera.position.x = Math.max(-2.5, Math.min(2.5, camera.position.x));
    camera.position.y = Math.max(0.5, Math.min(3.5, camera.position.y));
    camera.position.z = Math.max(-2.5, Math.min(2.5, camera.position.z));
  });

  return null;
};

interface RoomProps {
  modelUrls?: string[];
  firstPersonMode?: boolean;
}

const Room: React.FC<RoomProps> = ({ modelUrls = [], firstPersonMode = false }) => {
  const objects = useMemo(() => [
    { position: [-2, 1, 0] as [number, number, number], color: '#ff6b6b', speed: 1 },
    { position: [2, 1.5, -1] as [number, number, number], color: '#4ecdc4', speed: 1.2 },
    { position: [0, 2, -2] as [number, number, number], color: '#45b7d1', speed: 0.8 },
    { position: [-1.5, 0.5, 1.5] as [number, number, number], color: '#96ceb4', speed: 1.1 },
    { position: [1.5, 2.5, 1] as [number, number, number], color: '#feca57', speed: 0.9 },
  ], []);

  return (
    <>
      {/* Room Walls */}
      <Plane position={[0, 2, -3]} args={[6, 4]} rotation={[0, 0, 0]}>
        <meshStandardMaterial color="#2d3748" side={THREE.DoubleSide} />
      </Plane>
      <Plane position={[-3, 2, 0]} args={[6, 4]} rotation={[0, Math.PI / 2, 0]}>
        <meshStandardMaterial color="#2d3748" side={THREE.DoubleSide} />
      </Plane>
      <Plane position={[3, 2, 0]} args={[6, 4]} rotation={[0, -Math.PI / 2, 0]}>
        <meshStandardMaterial color="#2d3748" side={THREE.DoubleSide} />
      </Plane>
      
      {/* Floor */}
      <Plane position={[0, 0, 0]} args={[6, 6]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#4a5568" />
      </Plane>
      
      {/* Ceiling */}
      <Plane position={[0, 4, 0]} args={[6, 6]} rotation={[Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#2d3748" />
      </Plane>

      {/* Central Orb */}
      <Sphere position={[0, 2, 0]} args={[0.3]} >
        <meshStandardMaterial 
          color="#00ffff" 
          emissive="#00ffff" 
          emissiveIntensity={0.3}
          transparent
          opacity={0.8}
        />
      </Sphere>

      {/* Floating Objects (only if no models) */}
      {modelUrls.length === 0 && objects.map((obj, index) => (
        <FloatingObject
          key={index}
          position={obj.position}
          color={obj.color}
          speed={obj.speed}
        />
      ))}

      {/* Load 3D Models */}
      {modelUrls.map((url, index) => (
        <Model3D
          key={url + index}
          url={url}
          position={[index * 1.5 - (modelUrls.length * 0.75), 1, -1]}
          scale={0.5}
        />
      ))}

      {/* Welcome Text */}
      <Text
        position={[0, 3, -2.8]}
        fontSize={0.3}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {firstPersonMode ? 'First-Person 3D Space (Click + WASD)' : 'Spatial 3D Room'}
      </Text>

      {/* Ambient Lighting */}
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 2, 0]} color="#00ffff" intensity={0.6} />
      <pointLight position={[2, 3, 2]} color="#ffffff" intensity={0.4} />
      <pointLight position={[-2, 3, 2]} color="#ffffff" intensity={0.4} />
    </>
  );
};

interface ThreeJSRoomProps {
  modelUrls?: string[];
  firstPersonMode?: boolean;
}

export const ThreeJSRoom: React.FC<ThreeJSRoomProps> = ({ 
  modelUrls = [], 
  firstPersonMode = false 
}) => {
  const [instructions, setInstructions] = useState(true);

  useEffect(() => {
    if (firstPersonMode) {
      const timer = setTimeout(() => setInstructions(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [firstPersonMode]);

  return (
    <div className="relative w-full h-[600px] rounded-2xl overflow-hidden">
      {firstPersonMode && instructions && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10 bg-black/80 text-white px-6 py-3 rounded-lg">
          <p className="text-sm">Click to enter first-person mode • WASD or Arrow Keys to move • Space/Shift for up/down • ESC to exit</p>
        </div>
      )}
      <Canvas
        camera={{ position: firstPersonMode ? [0, 1.6, 3] : [0, 2, 4], fov: 75 }}
        style={{ background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)' }}
      >
        {firstPersonMode ? (
          <FirstPersonControls enabled={true} />
        ) : (
          <OrbitControls 
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            maxDistance={8}
            minDistance={2}
            maxPolarAngle={Math.PI / 2 + 0.3}
            minPolarAngle={Math.PI / 6}
          />
        )}
        <Environment preset="night" />
        <Room modelUrls={modelUrls} firstPersonMode={firstPersonMode} />
      </Canvas>
    </div>
  );
};
