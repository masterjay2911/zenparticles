import * as THREE from 'three';
import { ShapeType, ShapeGenerator } from '../types';

const generateSphere = (count: number): Float32Array => {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const x = Math.sin(phi) * Math.cos(theta);
    const y = Math.sin(phi) * Math.sin(theta);
    const z = Math.cos(phi);
    positions.set([x, y, z], i * 3);
  }
  return positions;
};

const generateHeart = (count: number): Float32Array => {
    const positions = new Float32Array(count * 3);
    const scale = 0.05;
    for (let i = 0; i < count; i++) {
        let placed = false;
        while (!placed) {
            const u = Math.random() * Math.PI;
            const v = Math.random() * 2 * Math.PI;

            const x = 16 * Math.pow(Math.sin(u), 3) * Math.sin(v);
            const y = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
            const z = 16 * Math.pow(Math.sin(u), 3) * Math.cos(v);
            
            // A crude way to get some volume, by randomizing the radius
            const r = Math.random() * 0.8 + 0.2;
            
            positions.set([x * scale * r, (y - 10) * scale * r, z * scale * r], i * 3);
            placed = true;
        }
    }
    return positions;
};


const generateFlower = (count: number): Float32Array => {
  const positions = new Float32Array(count * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const scale = 0.1;
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(i) * scale;
    const theta = i * goldenAngle;
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);
    // Add some z variation to make it 3D
    const z = (Math.sin(i * 0.1) * 0.2) * (i / count);
    positions.set([x, z, y], i * 3);
  }
  return positions;
};

const generateSaturn = (count: number): Float32Array => {
  const positions = new Float32Array(count * 3);
  const planetCount = Math.floor(count * 0.6);
  const ringCount = count - planetCount;

  // Planet
  for (let i = 0; i < planetCount; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = 0.6;
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.sin(phi) * Math.sin(theta);
    const z = r * Math.cos(phi);
    positions.set([x, y, z], i * 3);
  }

  // Ring
  for (let i = 0; i < ringCount; i++) {
    const angle = Math.random() * 2 * Math.PI;
    const innerRadius = 0.8;
    const outerRadius = 1.3;
    const radius = Math.sqrt(Math.random()) * (outerRadius - innerRadius) + innerRadius;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    positions.set([x, 0, z], (planetCount + i) * 3);
  }
  return positions;
};

const generateBuddha = (count: number): Float32Array => {
    const positions = new Float32Array(count * 3);
    const headCount = Math.floor(count * 0.3);
    const bodyCount = Math.floor(count * 0.5);
    const baseCount = count - headCount - bodyCount;

    // Head (Sphere)
    for (let i = 0; i < headCount; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = 0.4;
        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta) + 1.1;
        const z = r * Math.cos(phi);
        positions.set([x, y, z], i * 3);
    }

    // Body (Ellipsoid)
    for (let i = 0; i < bodyCount; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = Math.cbrt(Math.random());
        const x = r * 0.8 * Math.sin(phi) * Math.cos(theta);
        const y = r * 1.2 * Math.cos(phi) - 0.2; // Shift down
        const z = r * 0.8 * Math.sin(phi) * Math.sin(theta);
        if (y > -0.2) { // Keep points in the upper hemisphere
             positions.set([x, y, z], (headCount + i) * 3);
        } else {
            i--; // try again
        }
    }

    // Base (Torus)
    for (let i = 0; i < baseCount; i++) {
        const u = Math.random() * 2 * Math.PI;
        const v = Math.random() * 2 * Math.PI;
        const R = 1.0; // Major radius
        const r = 0.2; // Minor radius
        const x = (R + r * Math.cos(v)) * Math.cos(u);
        const y = r * Math.sin(v) - 1.4;
        const z = (R + r * Math.cos(v)) * Math.sin(u);
        positions.set([x, y, z], (headCount + bodyCount + i) * 3);
    }

    return positions;
};


const generateFireworks = (count: number): Float32Array => {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const radius = Math.cbrt(Math.random()) * 2; // Cube root for volume
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const x = radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.sin(phi) * Math.sin(theta);
    const z = radius * Math.cos(phi);
    positions.set([x, y, z], i * 3);
  }
  return positions;
};

const generators: { [key in ShapeType]: ShapeGenerator } = {
  sphere: generateSphere,
  heart: generateHeart,
  flower: generateFlower,
  saturn: generateSaturn,
  buddha: generateBuddha,
  fireworks: generateFireworks,
};

export const generateGeometry = (type: ShapeType, count: number): Float32Array => {
  return generators[type](count);
};
