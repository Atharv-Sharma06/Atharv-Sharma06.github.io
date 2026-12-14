// Sweep a circular profile around a trefoil. The tangent and radial vectors
// form a local lighting frame for the fine grooves along the surface.
export function sculpture(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true});
  if (!gl) return null;
  const software = gl.getExtension("WEBGL_debug_renderer_info");
  const lowPower = software && /swiftshader|llvmpipe/i.test(gl.getParameter(software.UNMASKED_RENDERER_WEBGL));
  if(lowPower){canvas.width=600;canvas.height=552;gl.viewport(0,0,600,552);}
  const program = gl.createProgram();
  function shader(type, code) {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec2 uv;
    uniform vec2 angles;
    varying vec3 normal, tangent;
    varying float phase, depth;
    vec3 rotate(vec3 v){
      vec2 c=cos(angles), s=sin(angles);
      v.yz=mat2(c.y,s.y,-s.y,c.y)*v.yz;
      v.xy=mat2(c.x,s.x,-s.x,c.x)*v.xy;
      return v;
    }
    void main(){
      float t=uv.x;
      vec3 center=vec3(sin(t)+2.*sin(2.*t),cos(t)-2.*cos(2.*t),-sin(3.*t));
      vec3 d=normalize(vec3(cos(t)+4.*cos(2.*t),-sin(t)+4.*sin(2.*t),-3.*cos(3.*t)));
      vec3 u=normalize(cross(d,vec3(0.,0.,1.)));
      vec3 n=u*cos(uv.y)+cross(d,u)*sin(uv.y);
      phase=t*162.;
      vec3 p=rotate(center+n*(.82+.024*cos(phase)));
      normal=rotate(n);
      tangent=rotate(d);
      depth=p.z;
      gl_Position=vec4(p.x*.23,-p.y*.25,-p.z*.22,1.);
    }`);
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec3 normal, tangent;
    varying float phase, depth;
    void main(){
      vec3 n=normalize(normal+.52*sin(phase)*tangent);
      vec3 light=normalize(vec3(-.55,-.85,.68));
      float diffuse=dot(n,light)*.5+.5;
      float gloss=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),24.);
      vec3 color=mix(vec3(.53,.069,.008),vec3(1.27,.43,.065),diffuse);
      color*=.86+.14*cos(phase);
      color*=.82+.22*smoothstep(-1.8,.8,depth);
      color+=gloss*vec3(.26,.19,.125);
      gl_FragColor=vec4(color,1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const rows=162*(lowPower?3:6), cols=lowPower?22:44, vertices=[], indices=[];
  for(let i=0;i<=rows;i++){
    for(let j=0;j<=cols;j++){
      vertices.push(i/rows*2*Math.PI,j/cols*2*Math.PI);
      if(i===rows || j===cols)continue;
      const a=i*(cols+1)+j, b=a+cols+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  function upload(type,data){
    gl.bindBuffer(type,gl.createBuffer());
    gl.bufferData(type,data,gl.STATIC_DRAW);
  }
  upload(gl.ARRAY_BUFFER,new Float32Array(vertices));
  upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
  const uv=gl.getAttribLocation(program,'uv');
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
  const angles=gl.getUniformLocation(program,'angles');
  return (rotation,tilt)=>{
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(angles,rotation,tilt);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}
