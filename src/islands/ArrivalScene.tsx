import { useEffect, useMemo, useRef, Suspense, type RefObject } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';

const finish = {phone: '#cbb598', forest: '#273a2d', gold:'#cead71'};
function Plaque({art,w,h,d,color}:{art:string;w:number;h:number;d:number;color:string}) {
  const texture = useLoader(THREE.TextureLoader,'/images/arrival/'+art+'.svg');
  texture.colorSpace = THREE.SRGBColorSpace;
  const shell = useMemo(()=>{
    const shape = new THREE.Shape();
    const left=-w/2, right=w/2, bottom=-h/2, top=h/2;
    const r=w*(art==='titanium' ? .148 : .04);
    shape.moveTo(left+r,bottom);
    shape.lineTo(right-r,bottom); shape.quadraticCurveTo(right,bottom,right,bottom+r);
    shape.lineTo(right,top-r); shape.quadraticCurveTo(right,top,right-r,top);
    shape.lineTo(left+r,top); shape.quadraticCurveTo(left,top,left,top-r);
    shape.lineTo(left,bottom+r); shape.quadraticCurveTo(left,bottom,left+r,bottom);
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:d,bevelThickness:.006,bevelSize:.005,bevelSegments:3});
    geometry.translate(0,0,-d/2);
    return geometry;
  },[art,w,h,d]);
  return <group>
    <mesh geometry={shell}><meshStandardMaterial color={color} metalness={.86} roughness={.25}/></mesh>
    <mesh position-z={d/2+.007}><planeGeometry args={[w,h]}/><meshStandardMaterial map={texture} transparent alphaTest={.15} roughness={.44} metalness={.38} /></mesh>
    {art==='titanium' && [[45,44],[93,72],[45,101]].map(([x,y])=>
      <group key={y} position={[(x/240-.5)*w,(.5-y/500)*h,d/2+.017]}>
        <mesh><torusGeometry args={[.118,.012,10,48]}/><meshStandardMaterial color="#d1c1a5" metalness={.92} roughness={.18}/></mesh>
        <mesh scale={[.103,.103,.023]}><sphereGeometry args={[1,28,14]}/><meshPhysicalMaterial color="#121a20" metalness={.57} roughness={.18} clearcoat={1}/></mesh>
      </group>)}
  </group>;
}
function Studio() {
  const {gl,scene} = useThree();
  useEffect(()=>{
    const room = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(gl);
    const reflections = pmrem.fromScene(room,.035);
    scene.environment = reflections.texture;
    room.dispose(); pmrem.dispose();
    return ()=>{scene.environment=null;reflections.dispose();};
  },[gl,scene]);
  return null;
}
const poses = [
  [[.1,.15,0,1,-.17,-.44,-.15], [1.02,.77,-.4,.8,.1,-.35,-.25],[-.67,-.72,.7,.95,.16,-.30,.14],[0,0,0,0,0,0,0]],
  [[0,.1,-1,0,0,1,-.3],[.35,.35,-.2,1.22,-.08,-.22,-.24],[-.13,-.05,.3,1.43,.07,-.30,.10],[0,0,0,0,0,0,0]],
  [[0,0,-1,0,0,1,0],[0,.2,-1,0,0,1,0],[0,0,-1,0,0,1,0],[0,0,.2,1,.05,-.32,-.13]]
];
function UtilityCore({ ringARef, ringBRef, satellitesRef }: {
  ringARef: RefObject<THREE.Group | null>;
  ringBRef: RefObject<THREE.Group | null>;
  satellitesRef: RefObject<THREE.Group | null>;
}) {
  const bolt = useMemo(() => {
    const shape = new THREE.Shape();
    [[.26, .95], [-.52, -.1], [-.1, -.1], [-.3, -.95], [.58, .22], [.16, .22]].forEach(([x, y], i) =>
      i ? shape.lineTo(x, y) : shape.moveTo(x, y)
    );
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: .14,
      bevelThickness: .035,
      bevelSize: .032,
      bevelSegments: 4
    });
    geo.translate(0, 0, -.07);
    return geo;
  }, []);

  const badgeShape = useMemo(() => {
    const s = new THREE.Shape();
    const r = .26, w = .92, h = .92;
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: .12,
      bevelThickness: .04,
      bevelSize: .035,
      bevelSegments: 4
    });
    geo.translate(0, 0, -.06);
    return geo;
  }, []);

  return (
    <group>
      {/* Frosted Deep Forest & Glass Squircle Base */}
      <mesh geometry={badgeShape} position-z={-.08}>
        <meshPhysicalMaterial
          color="#1e3124"
          metalness={.45}
          roughness={.16}
          clearcoat={1}
          clearcoatRoughness={.08}
        />
      </mesh>

      {/* Polished Royal Gold Rim Frame */}
      <mesh position-z={-.02}>
        <torusGeometry args={[1.05, .028, 16, 64]} />
        <meshPhysicalMaterial color="#e5bb74" metalness={.94} roughness={.16} clearcoat={.8} />
      </mesh>

      {/* Centerpiece Sculpted Gold Lightning Bolt */}
      <mesh geometry={bolt} position-z={.12}>
        <meshPhysicalMaterial
          color="#f0cb85"
          emissive="#8a5e18"
          emissiveIntensity={.22}
          metalness={.95}
          roughness={.14}
          clearcoat={1}
        />
      </mesh>

      {/* Kinetic Gyro Ring A (Titanium Gold) */}
      <group ref={ringARef} rotation={[.52, .2, 0]}>
        <mesh>
          <torusGeometry args={[1.38, .022, 14, 72]} />
          <meshStandardMaterial color="#d8c39e" metalness={.92} roughness={.18} />
        </mesh>
      </group>

      {/* Kinetic Gyro Ring B (Deep Forest Gold) */}
      <group ref={ringBRef} rotation={[-.48, -.35, .4]}>
        <mesh>
          <torusGeometry args={[1.56, .016, 12, 72]} />
          <meshStandardMaterial color="#c3a463" metalness={.9} roughness={.22} />
        </mesh>
      </group>

      {/* 4 Orbiting Utility Service Satellites: Water, Energy, Gas, Telecom */}
      <group ref={satellitesRef}>
        {/* Water / Municipal (Sapphire Glass) */}
        <mesh position={[1.38, .32, .25]}>
          <sphereGeometry args={[.13, 24, 24]} />
          <meshPhysicalMaterial color="#60a5fa" metalness={.25} roughness={.08} clearcoat={1} />
        </mesh>
        {/* Gas / Fuel (Amber Gem) */}
        <mesh position={[-1.35, -.28, .3]}>
          <octahedronGeometry args={[.15, 0]} />
          <meshPhysicalMaterial color="#f59e0b" metalness={.75} roughness={.15} clearcoat={1} />
        </mesh>
        {/* Telecom / Recharge (Emerald Node) */}
        <mesh position={[.25, 1.45, -.2]}>
          <icosahedronGeometry args={[.13, 0]} />
          <meshPhysicalMaterial color="#34d399" metalness={.55} roughness={.15} clearcoat={1} />
        </mesh>
        {/* Insurance / FASTag (Champagne Pearl) */}
        <mesh position={[-.22, -1.42, .22]}>
          <sphereGeometry args={[.12, 24, 24]} />
          <meshPhysicalMaterial color="#f3dfab" metalness={.92} roughness={.14} clearcoat={1} />
        </mesh>
      </group>
    </group>
  );
}

function Models({mode,onReady}:{mode:number;onReady:()=>void}) {
  const root = useRef<THREE.Group>(null!);
  const ringARef = useRef<THREE.Group>(null);
  const ringBRef = useRef<THREE.Group>(null);
  const satellitesRef = useRef<THREE.Group>(null);
  const time = useRef(0), progress = useRef(1);
  const start = useRef(poses[0].map(p=>[...p]));
  const values = useRef(poses[0].map(p=>[...p]));
  const drag = useRef({down:false,last:0,angle:0});
  const {gl,viewport} = useThree();
  useEffect(()=>{start.current=values.current.map(p=>[...p]);progress.current=0;},[mode]);
  useEffect(()=>{
    const canvas=gl.domElement;
    const down=(e:PointerEvent)=>{drag.current.down=true; drag.current.last=e.clientX;canvas.setPointerCapture(e.pointerId);};
    const move=(e:PointerEvent)=>{if(drag.current.down){drag.current.angle=THREE.MathUtils.clamp(drag.current.angle+(e.clientX-drag.current.last)*.007,-.85,.85);drag.current.last=e.clientX;}};
    const up=()=>{drag.current.down=false;};
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('lostpointercapture',up);
    return ()=>{canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('lostpointercapture',up);};
  },[gl]);
  const first=useRef(true);
  useFrame((state,dt)=>{
    if(first.current){first.current=false;onReady();}
    const delta=Math.min(.05,dt);time.current+=delta;
    progress.current=Math.min(1,progress.current+delta/1.2);
    const p=progress.current, eased=p<.5?8*p**4:1-(-2*p+2)**4/2;
    state.camera.position.z=8+.85*Math.sin(Math.PI*p);
    root.current.scale.setScalar(Math.min(viewport.width/4.75,viewport.height/4.15));
    if(!drag.current.down)drag.current.angle*=Math.exp(-delta*2);
    root.current.rotation.y=THREE.MathUtils.damp(root.current.rotation.y,drag.current.angle+state.pointer.x*.06,5,delta);
    root.current.children.forEach((obj,i)=>{
      const v=values.current[i], target=poses[mode][i];
      for(let n=0;n<v.length;n++)v[n]=THREE.MathUtils.lerp(start.current[i][n],target[n],eased);
      const phase=time.current*.55+i*2;
      obj.position.set(v[0]+Math.cos(phase)*.045,v[1]+Math.sin(phase)*.065,v[2]);
      obj.scale.setScalar(Math.max(v[3],.001));obj.visible=v[3]>.002;
      obj.rotation.set(v[4],v[5]+.045*Math.sin(phase),v[6]);
    });
    if (ringARef.current) ringARef.current.rotation.z = time.current * .35;
    if (ringBRef.current) ringBRef.current.rotation.z = -time.current * .25;
    if (satellitesRef.current) {
      satellitesRef.current.rotation.z = time.current * .22;
      satellitesRef.current.rotation.x = Math.sin(time.current * .4) * .18;
    }
  });
  return <group ref={root}>
    <group><Plaque art="titanium" w={1.43} h={2.98} d={.13} color={finish.phone}/></group>
    <group><Plaque art="gold" w={2.08} h={1.28} d={.038} color={finish.gold}/></group>
    <group><Plaque art="forest" w={2.08} h={1.28} d={.038} color={finish.forest}/></group>
    <group><UtilityCore ringARef={ringARef} ringBRef={ringBRef} satellitesRef={satellitesRef} /></group>
  </group>;
}
export default function ArrivalScene({mode,visible,onReady}:{mode:number;visible:boolean;onReady:()=>void}) {
  return <Canvas frameloop={visible?'always':'never'} dpr={[1,1.6]} camera={{position:[0,0,8],fov:30}} gl={{alpha:true,antialias:true,powerPreference:'low-power'}}>
    <Studio/><ambientLight intensity={1.05}/><directionalLight position={[3,5,6]} color="#fff2d8" intensity={1.55}/>
    <Suspense fallback={null}><Models mode={mode} onReady={onReady}/></Suspense>
  </Canvas>;
}
