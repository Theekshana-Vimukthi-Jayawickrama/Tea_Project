"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useMemo } from "react";
import { Vector2 } from "three";
import type { CameraState } from "./journey-canvas";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uJourney;
  uniform vec2 uAspect;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 xy = floor(p);
    vec2 f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(hash(xy), hash(xy+vec2(1.,0.)), f.x),
               mix(hash(xy+vec2(0.,1.)),hash(xy+1.),f.x),f.y);
  }
  float detail(vec2 p) { return 0.64*noise(p) + 0.26*noise(p*2.14) + 0.10*noise(p*4.42); }
  void main() {
    float t = uTime;
    vec2 uv = vUv;
    float ground = 1.-smoothstep(5.5, 7.0, uJourney);
    float cup = smoothstep(8.6, 9.75, uJourney);
    float bands = smoothstep(.08, .46, uv.y) * (1.-smoothstep(.48, .78, uv.y));
    vec2 mistPosition = vec2(uv.x*5.6-t*.09-uJourney*.19, uv.y*18.0+t*.04);
    float mist = smoothstep(.29, .78, detail(mistPosition)) * bands * ground * .23;
    float stem = .53 + sin(uv.y*13.0+t*.53)*.025 + sin(t*.38)*.012;
    float spread = .025 + max(uv.y-.46,0.)*.37;
    float steam = exp(-pow((uv.x-stem)*uAspect.x/spread,2.0));
    steam *= smoothstep(.46,.63,uv.y) * (1.-smoothstep(.66,.96,uv.y));
    steam *= detail(vec2(uv.x*33.0+t*.12,uv.y*14.0-t*.69)) * cup * .49;
    vec3 fog = mix(vec3(.80,.85,.81),vec3(.98,.91,.75),cup);
    gl_FragColor = vec4(fog, mist + steam);
  }
`;

function Weather({ camera }: { camera: MutableRefObject<CameraState> }) {
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uJourney: { value: 0 },
    uAspect: { value: new Vector2(1, 1) },
  }), []);

  useFrame(({ size }) => {
    uniforms.uTime.value = camera.current.time;
    uniforms.uJourney.value = camera.current.position;
    uniforms.uAspect.value.x = size.width / Math.max(size.height, 1);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial transparent depthTest={false} depthWrite={false}
        uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  );
}

export function Atmosphere({ camera }: { camera: MutableRefObject<CameraState> }) {
  return (
    <Canvas className="weather" aria-hidden="true" dpr={0.65}
      gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}>
      <Weather camera={camera} />
    </Canvas>
  );
}
