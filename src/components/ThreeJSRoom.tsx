import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box, Sphere, Plane, Environment } from '@react-three/drei';
import * as THREE from 'three';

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

const Room: React.FC = () => {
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

      {/* Floating Objects */}
      {objects.map((obj, index) => (
        <FloatingObject
          key={index}
          position={obj.position}
          color={obj.color}
          speed={obj.speed}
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
        Spatial 3D Room
      </Text>

      {/* Ambient Lighting */}
      <ambientLight intensity={0.4} />
      <pointLight position={[0, 2, 0]} color="#00ffff" intensity={0.6} />
      <pointLight position={[2, 3, 2]} color="#ffffff" intensity={0.4} />
      <pointLight position={[-2, 3, 2]} color="#ffffff" intensity={0.4} />
    </>
  );
};

export const ThreeJSRoom: React.FC = () => {
  return (
    <div className="w-full h-[600px] rounded-2xl overflow-hidden">
      <Canvas
        camera={{ position: [0, 2, 4], fov: 75 }}
        style={{ background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)' }}
      >
        <OrbitControls 
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          maxDistance={8}
          minDistance={2}
          maxPolarAngle={Math.PI / 2 + 0.3}
          minPolarAngle={Math.PI / 6}
        />
        <Environment preset="night" />
        <Room />
      </Canvas>
    </div>
  );
};