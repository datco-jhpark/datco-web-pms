'use client'

import { Suspense, useRef, useEffect, useState } from 'react'
import { Canvas, useLoader, useFrame } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Grid, Environment } from '@react-three/drei'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import * as THREE from 'three'

interface ModelProps {
  url: string
  fileType: 'stl' | 'obj' | 'step'
}

function STLModel({ url }: { url: string }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const geometry = useLoader(STLLoader, url)

  useEffect(() => {
    if (meshRef.current && geometry) {
      // Center the geometry
      geometry.computeBoundingBox()
      const center = new THREE.Vector3()
      geometry.boundingBox?.getCenter(center)
      geometry.translate(-center.x, -center.y, -center.z)

      // Compute normals for proper lighting
      geometry.computeVertexNormals()
    }
  }, [geometry])

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshStandardMaterial
        color="#3f6ab5"
        metalness={0.3}
        roughness={0.4}
        flatShading={false}
      />
    </mesh>
  )
}

function OBJModel({ url }: { url: string }) {
  const meshRef = useRef<THREE.Group>(null)
  const obj = useLoader(OBJLoader, url)

  useEffect(() => {
    if (meshRef.current && obj) {
      // Center the object
      const box = new THREE.Box3().setFromObject(obj)
      const center = new THREE.Vector3()
      box.getCenter(center)
      obj.position.sub(center)

      // Apply material to all meshes
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material = new THREE.MeshStandardMaterial({
            color: '#3f6ab5',
            metalness: 0.3,
            roughness: 0.4,
          })
        }
      })
    }
  }, [obj])

  return <primitive ref={meshRef} object={obj} />
}

function Model({ url, fileType }: ModelProps) {
  if (fileType === 'stl') {
    return <STLModel url={url} />
  } else if (fileType === 'obj') {
    return <OBJModel url={url} />
  }
  return null
}

function LoadingSpinner() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
        <p className="mt-4 text-sm text-gray-600">3D 모델 로딩 중...</p>
      </div>
    </div>
  )
}

interface ModelViewerProps {
  fileUrl: string
  fileName: string
}

export default function ModelViewer({ fileUrl, fileName }: ModelViewerProps) {
  const [error, setError] = useState<string | null>(null)
  const [fileType, setFileType] = useState<'stl' | 'obj' | 'step' | null>(null)

  useEffect(() => {
    // Determine file type from filename
    const ext = fileName.split('.').pop()?.toLowerCase()
    if (ext === 'stl') {
      setFileType('stl')
    } else if (ext === 'obj') {
      setFileType('obj')
    } else if (ext === 'step' || ext === 'stp') {
      setFileType('step')
    } else {
      setError('지원하지 않는 파일 형식입니다.')
    }
  }, [fileName])

  if (error) {
    return (
      <div className="flex h-96 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50">
        <div className="text-center">
          <svg
            className="mx-auto h-12 w-12 text-red-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <p className="mt-2 text-sm text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  if (fileType === 'step') {
    return (
      <div className="flex h-96 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50">
        <div className="text-center">
          <svg
            className="mx-auto h-12 w-12 text-yellow-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="mt-2 text-sm text-gray-600">STEP 파일은 현재 미리보기를 지원하지 않습니다.</p>
          <p className="mt-1 text-xs text-gray-500">파일을 다운로드하여 CAD 프로그램에서 확인해주세요.</p>
        </div>
      </div>
    )
  }

  if (!fileType) {
    return <LoadingSpinner />
  }

  return (
    <div className="h-[600px] w-full rounded-lg bg-gray-100">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 100]} fov={50} />

        {/* Lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <directionalLight position={[-10, -10, -5]} intensity={0.5} />
        <pointLight position={[0, 10, 0]} intensity={0.5} />

        {/* Grid */}
        <Grid
          infiniteGrid
          cellSize={10}
          cellThickness={0.5}
          sectionSize={50}
          sectionThickness={1}
          fadeDistance={200}
          fadeStrength={1}
          args={[200, 200]}
        />

        {/* 3D Model */}
        <Suspense fallback={null}>
          <Model url={fileUrl} fileType={fileType} />
        </Suspense>

        {/* Controls */}
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          rotateSpeed={0.5}
          zoomSpeed={0.5}
          panSpeed={0.5}
          minDistance={10}
          maxDistance={500}
        />

        {/* Environment */}
        <Environment preset="studio" />
      </Canvas>

      {/* Controls Info */}
      <div className="mt-2 rounded-b-lg bg-gray-800 px-4 py-2 text-xs text-gray-300">
        <div className="flex items-center justify-between">
          <span>🖱️ 좌클릭: 회전 | 휠: 줌 | 우클릭: 이동</span>
          <span className="text-gray-400">{fileName}</span>
        </div>
      </div>
    </div>
  )
}
