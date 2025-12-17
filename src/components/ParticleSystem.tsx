import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, extend } from '@react-three/fiber';
import { shaderMaterial } from '@react-three/drei';
import { generateGeometry } from '../utils/geometryFactory';
import { ParticleProps } from '../types';

const PARTICLE_COUNT = 20000;
const TRAIL_LENGTH = 5;
const TOTAL_VERTICES = PARTICLE_COUNT * TRAIL_LENGTH;

// GLSL noise function (simplistic version)
const glsl_noise = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857; // 1.0/7.0
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

const ParticleMaterial = shaderMaterial(
  {
    uTime: 0,
    uColor: new THREE.Color(1.0, 1.0, 1.0),
    uTension: 0,
    uExplosion: 0,
    uPixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
  },
  // Vertex Shader
  `
    attribute vec3 targetPos;
    attribute float randomness;
    attribute float pScale;
    attribute float trailIdx;
    
    uniform float uTime;
    uniform float uTension; // Visual tension (inverted hand tension)
    uniform float uExplosion;

    varying float vAlpha;
    varying float vTrailFade;

    ${glsl_noise}

    void main() {
        // --- Target Position Interpolation ---
        // uTension 0 = contracted to origin, uTension 1 = expanded to shape
        float tension = pow(uTension, 2.0);
        vec3 pos = mix(vec3(0.0), targetPos, tension);

        // --- Breathing Effect ---
        float breath = sin(uTime * 0.5 + randomness * 10.0) * 0.1 * tension;
        pos += normalize(targetPos) * breath;
        
        // --- Turbulence ---
        float turbulence = snoise(targetPos * 0.1 + uTime * 0.2) * 0.4 * tension;
        pos += turbulence;

        // --- Gravitational Pull ---
        pos.y -= (1.0 - tension) * 2.0 * randomness;

        // --- Explosion ---
        vec3 explosionDir = normalize(targetPos - vec3(0.0, 1.0, 0.0));
        pos += explosionDir * uExplosion * 10.0;
        
        // --- Trail Effect ---
        // This is a simplified trail - we store previous positions in the texture
        // A simpler way for this context is to just lag the interpolation
        float trailLag = pow(trailIdx / float(${TRAIL_LENGTH}), 2.0);
        pos = mix(pos, vec3(0.0), trailLag * (1.0 - tension));

        vec4 modelPosition = modelMatrix * vec4(pos, 1.0);
        vec4 viewPosition = viewMatrix * modelPosition;
        vec4 projectionPosition = projectionMatrix * viewPosition;

        gl_Position = projectionPosition;

        // --- Point Size ---
        float pointSize = 80.0 * pScale * (1.0 / -viewPosition.z);
        pointSize *= (1.0 - trailLag * 0.7); // Trails are smaller
        gl_PointSize = pointSize;
        
        // --- Alpha & Fading ---
        vTrailFade = 1.0 - trailLag;
        vAlpha = tension * vTrailFade;
        vAlpha = clamp(vAlpha, 0.0, 1.0);
    }
  `,
  // Fragment Shader
  `
    uniform vec3 uColor;
    varying float vAlpha;
    varying float vTrailFade;

    void main() {
        // Soft circle
        float dist = length(gl_PointCoord - vec2(0.5));
        float strength = 1.0 - (dist * 2.0);
        strength = pow(strength, 2.0);
        
        if (strength < 0.01) discard;

        // Color: Hot center, fades to uColor
        vec3 color = mix(uColor, vec3(1.0, 1.0, 1.0), strength * 0.8);
        
        // Fade out trails
        float alpha = strength * vAlpha;

        gl_FragColor = vec4(color, alpha);
    }
  `
);

extend({ ParticleMaterial });

const ParticleSystem: React.FC<ParticleProps> = ({ handData, shape, color }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const explosionRef = useRef(0);

  const [attributes] = useMemo(() => {
    const positions = new Float32Array(TOTAL_VERTICES * 3);
    const targetPos = new Float32Array(TOTAL_VERTICES * 3);
    const randomness = new Float32Array(TOTAL_VERTICES);
    const pScale = new Float32Array(TOTAL_VERTICES);
    const trailIdx = new Float32Array(TOTAL_VERTICES);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const baseIndex = i * TRAIL_LENGTH;
      const randomVec = new THREE.Vector3(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2
      ).normalize().multiplyScalar(Math.random() * 5);
      
      const scale = Math.random() * 0.5 + 0.5;

      for (let j = 0; j < TRAIL_LENGTH; j++) {
        const index = baseIndex + j;
        positions.set(randomVec.toArray(), index * 3);
        randomness[index] = Math.random();
        pScale[index] = scale;
        trailIdx[index] = j;
      }
    }
    return [{ positions, targetPos, randomness, pScale, trailIdx }];
  }, []);

  useEffect(() => {
    if (!pointsRef.current) return;
    
    const newTargetData = generateGeometry(shape, PARTICLE_COUNT);
    const targetPosAttr = pointsRef.current.geometry.getAttribute('targetPos') as THREE.BufferAttribute;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        for (let j = 0; j < TRAIL_LENGTH; j++) {
            targetPosAttr.array.set(
                [newTargetData[i*3], newTargetData[i*3+1], newTargetData[i*3+2]],
                (i * TRAIL_LENGTH + j) * 3
            );
        }
    }
    
    targetPosAttr.needsUpdate = true;
  }, [shape]);

  useEffect(() => {
    if (handData.clap) {
      explosionRef.current = 1.0;
    }
  }, [handData.clap]);
  
  useEffect(() => {
    if (materialRef.current) {
        materialRef.current.uniforms.uColor.value.set(color);
    }
  }, [color])

  useFrame((state, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta;
      
      // Inverted control: open hand (low tension) -> high visual tension (expand)
      const visualTension = 1.0 - handData.tension;
      materialRef.current.uniforms.uTension.value = THREE.MathUtils.lerp(
          materialRef.current.uniforms.uTension.value,
          visualTension,
          0.05
      );

      // Cool down explosion
      explosionRef.current = Math.max(0, explosionRef.current - delta * 1.5);
      materialRef.current.uniforms.uExplosion.value = explosionRef.current;
    }
  });
  
  // Cleanup
  useEffect(() => {
    return () => {
        if(pointsRef.current) {
            pointsRef.current.geometry.dispose();
        }
        if(materialRef.current) {
            materialRef.current.dispose();
        }
    }
  }, [])

  return (
    // @ts-ignore
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={TOTAL_VERTICES}
          array={attributes.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-targetPos"
          count={TOTAL_VERTICES}
          array={attributes.targetPos}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-randomness"
          count={TOTAL_VERTICES}
          array={attributes.randomness}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-pScale"
          count={TOTAL_VERTICES}
          array={attributes.pScale}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-trailIdx"
          count={TOTAL_VERTICES}
          array={attributes.trailIdx}
          itemSize={1}
        />
      </bufferGeometry>
      {/* @ts-ignore */}
      <particleMaterial ref={materialRef} transparent={true} depthWrite={false} />
    </points>
  );
};

export default ParticleSystem;
