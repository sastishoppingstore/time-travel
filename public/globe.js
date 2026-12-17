import * as THREE from "/scene/three.module.js";
const canvas = document.createElement("canvas");
const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
if (gl) {
  const r = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  r.setSize(innerWidth<700?384:820, innerWidth<700?384:820, false);
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
  cam.position.z = 4.2;
  const map = await new THREE.TextureLoader().loadAsync("/earth.jpg");
  map.colorSpace = THREE.SRGBColorSpace;
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 64, 48),
    new THREE.MeshPhongMaterial({ map, shininess: 4 }),
  );
  earth.rotation.set(0.34, -2.9, -0.2);
  const sun = new THREE.DirectionalLight(0xfff8ea, 3.2);
  sun.position.set(-3, 4, 3);
  scene.add(earth, sun, new THREE.AmbientLight(0xc4edff, 2.1));
  const orbit = new THREE.Group();
  orbit.rotation.set(0.5, 0, 0.35);
  scene.add(orbit);
  const points = [];
  for (let j = 0; j <= 140; j++) {
    const a = (j * Math.PI) / 70;
    points.push(new THREE.Vector3(Math.cos(a) * 1.31, 0, Math.sin(a) * 1.31));
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineDashedMaterial({
      color: 0xffe4a1,
      dashSize: 0.052,
      gapSize: 0.045,
    }),
  );
  line.computeLineDistances();
  orbit.add(line);
  const jet = new THREE.Group();
  function piece(x, y, z, w, d, l, color = 0xffffff, rz = 0) {
    const part = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 14),
      new THREE.MeshStandardMaterial({ color, roughness: 0.4 }),
    );
    part.scale.set(w, d, l);
    part.position.set(x, y, z);
    part.rotation.z = rz;
    jet.add(part);
    return part;
  }
  piece(0, 0, 0, 0.26, 0.045, 0.045);
  for (const sign of [-1, 1]) {
    const wing = piece(-0.02, 0, 0.115 * sign, 0.062, 0.012, 0.145);
    wing.rotation.y = -sign * 0.47;
    const tail = piece(-0.195, 0, 0.047 * sign, 0.035, 0.009, 0.078);
    tail.rotation.y = -sign * 0.55;
    piece(0.027, -0.035, 0.102 * sign, 0.052, 0.026, 0.026, 0xffab21);
  }
  piece(-0.2, 0.047, 0, 0.036, 0.077, 0.012, 0xffac27, 0.55);
  piece(0.165, 0.027, 0, 0.043, 0.013, 0.033, 0x153449);
  for(const sign of [-1,1]){
    for(let j=0;j<9;j++)piece(.105-j*.026,.014,.041*sign,.008,.01,.006,0x102e52)
    piece(-.04,.002,.043*sign,.127,.005,.004,0x00877d)
  }
  jet.scale.setScalar(1.17)
  orbit.add(jet)
  const glow=new THREE.Mesh(new THREE.SphereGeometry(1.05,64,48),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec3 n; varying vec3 view; void main(){ n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.);view=-p.xyz; gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 n; varying vec3 view; void main(){float a=pow(1.-max(dot(normalize(n),normalize(view)),0.),2.4);gl_FragColor=vec4(.2,.8,1.,a);}'
  }))
  scene.add(glow)
  canvas.className = "globe";
  canvas.setAttribute("aria-hidden", "true");
  const hero = document.querySelector(".hero");
  document.querySelector(".orb").append(canvas);
  let t = 0,
    last = 0;
  function draw(now) {
    requestAnimationFrame(draw);
    if (
      now - last < 33 ||
      document.hidden ||
      scrollY > 700 ||
      hero.querySelector(".atlas").hidden ||
      (hero.classList.contains("paused") && last)
    )
      return;
    t += Math.min(0.05, (now - last) * 0.001);
    last = now;
    earth.rotation.y = -2.9 + t * 0.105;
    let a = 1.9 - t * 0.52;
    jet.position.set(Math.cos(a) * 1.31, 0, Math.sin(a) * 1.31);
    jet.rotation.set(0, Math.PI / 2 - a, 0);
    r.render(scene, cam);
  }
  requestAnimationFrame(draw);
}
