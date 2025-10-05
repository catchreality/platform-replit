import React, { useRef, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface Video360ViewerProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  title: string;
}

function VideoSphere({ videoUrl }: { videoUrl: string }) {
  const videoRef = useRef<HTMLVideoElement>(document.createElement('video'));
  const textureRef = useRef<THREE.VideoTexture | null>(null);
  const { camera, gl } = useThree();

  useEffect(() => {
    const video = videoRef.current;
    video.src = videoUrl;
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.muted = false;
    video.play();

    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.format = THREE.RGBAFormat;
    // Fix mirror flip by inverting the texture horizontally
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.x = -1;
    textureRef.current = texture;

    return () => {
      video.pause();
      texture.dispose();
    };
  }, [videoUrl]);

  useFrame(() => {
    if (textureRef.current) {
      textureRef.current.needsUpdate = true;
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[500, 60, 40]} />
      <meshBasicMaterial map={textureRef.current} side={THREE.BackSide} />
    </mesh>
  );
}

function CameraController() {
  const { camera, gl } = useThree();
  const [isRotating, setIsRotating] = useState(false);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const previousMouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      setIsRotating(true);
      previousMouse.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isRotating) return;

      const deltaX = e.clientX - previousMouse.current.x;
      const deltaY = e.clientY - previousMouse.current.y;

      setRotation((prev) => ({
        x: prev.x + deltaY * 0.002,
        y: prev.y + deltaX * 0.002,
      }));

      previousMouse.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      setIsRotating(false);
    };

    gl.domElement.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      gl.domElement.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isRotating, gl.domElement]);

  useFrame(() => {
    camera.rotation.x = THREE.MathUtils.clamp(rotation.x, -Math.PI / 2, Math.PI / 2);
    camera.rotation.y = rotation.y;
    camera.rotation.order = 'YXZ';
  });

  return null;
}

const Video360Viewer: React.FC<Video360ViewerProps> = ({ isOpen, onClose, videoUrl, title }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-full h-[80vh] p-0 bg-black">
        <div className="relative w-full h-full">
          <div className="absolute top-4 left-4 z-10">
            <h3 className="text-white text-lg font-semibold">{title}</h3>
            <p className="text-white/70 text-sm">Drag to look around the 360° video</p>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
          
          <Canvas
            camera={{ position: [0, 0, 0.1], fov: 75 }}
            style={{ width: '100%', height: '100%', cursor: 'grab' }}
          >
            <VideoSphere videoUrl={videoUrl} />
            <CameraController />
          </Canvas>
          
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
            <div className="bg-black/50 text-white px-4 py-2 rounded-full text-sm backdrop-blur-sm">
              Drag to explore the 360° video
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default Video360Viewer;
