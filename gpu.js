// Orthographic island. Upload the mesh, lamp billboards and shadow map once.
// Only the camera and lava clock change. WebGL 1 needs no extensions here.
window.makeGPU = function (canvas, faces, lamps, shadow, side) {
  'use strict';
  let gl;
  try {
    gl = canvas.getContext('webgl', {alpha:true, antialias:true, depth:true, stencil:false});
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, source) {
      const s = gl.createShader(type);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      gl.attachShader(program,s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec3 position, aux, color, dim;
      uniform vec3 right, up, eye;
      uniform vec2 zoom;
      uniform bool glow;
      varying highp vec3 uvw;
      varying highp vec3 world;
      varying mediump vec3 rgb, shade;
      void main() {
        vec2 xy = vec2(dot(position,right),dot(position,up));
        float z = dot(position,eye);
        if(glow) {
          xy += aux.xy * aux.z;
          z += max(0.08,aux.z*0.4);
        }
        gl_Position = vec4(xy*zoom,-z/9.0,1.0);
        rgb = color;
        shade = dim;
        uvw = aux;
        world = position;
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying highp vec3 uvw;
      varying highp vec3 world;
      uniform float clockTime;
      varying mediump vec3 rgb, shade;
      uniform highp sampler2D depths;
      uniform bool glow;
      void main() {
        if(glow) {
          float d = length(uvw.xy);
          float a = d < 0.27 ? mix(223.0,87.0,d/0.27)
                             : 87.0*max(0.0,(1.0-d)/0.73);
          gl_FragColor = vec4(rgb,1.0)*(a/255.0);
        } else if (uvw.z > 18.0) {
          // A travelling thermal pattern flows out from the well and down the cliff.
          float d = length(world.xz) - min(0.,world.y)*0.81;
          float a = atan(world.z+0.00001,world.x+0.00001);
          float p = d*9.0-clockTime;
          float stream = sin(p+2.*sin(18.*a-0.5*p))*.6
                       + sin(2.*p+sin(42.*a+p))*.25 + .15*sin(0.5*p+78.*a);
          vec3 color = mix(vec3(.90,.075,.016),vec3(1.,.58,.04),
                           clamp(rgb.g+stream*.43,0.,1.));
          color = mix(color,vec3(1.,.98,.49),smoothstep(.50,1.02,rgb.g+.56*stream));
          gl_FragColor = vec4(color,1.);
        } else {
          vec2 z = texture2D(depths,uvw.xy).ra;
          float depth = dot(z,vec2(256.0,1.0))*(16.0/257.0)-8.0;
          gl_FragColor = vec4(depth > uvw.z ? shade : rgb,1.0);
        }
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u = name => gl.getUniformLocation(program,name);
    const right=u('right'), up=u('up'), eye=u('eye'), zoom=u('zoom'), glow=u('glow');

    // Two normalized bytes encode a depth in [-8,8]. No float texture needed.
    const tex = new Uint8Array(shadow.length*2);
    for (let i=0; i<shadow.length; i++) {
      const z = Math.max(0, Math.min(65535,Math.round((shadow[i]+8)*65535/16)));
      tex[i*2]=z>>8;
      tex[i*2+1]=z&255;
    }
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,side,side,0,
      gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,tex);
    for (const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
    for (const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    gl.uniform1i(u('depths'),0);

    const mesh=faces.length*3, flares=lamps.length*6;
    const data=new Float32Array((mesh+flares)*8), bytes=new Uint8Array(data.buffer);
    const ids=new Int8Array(faces.length);
    function putRGB(k,c) {
      bytes[k*4]=c&255; bytes[k*4+1]=(c>>8)&255; bytes[k*4+2]=(c>>16)&255;
    }
    let p=0;
    for (const f of faces) {
      ids[p/24]=f.id;
      for (let j=0;j<3;j++,p+=8) {
        const s=f.s[j];
        data.set(f.v[j],p);
        data[p+3]=(s[0]+.5)/side;
        data[p+4]=(s[1]+.5)/side;
        data[p+5]=f.lit===2 ? 20 : f.lit ? 16 : s[2]+f.bias;
        putRGB(p+6,f.c);
        putRGB(p+7,f.dim);
      }
    }
    for (const {p:center,r,t} of lamps) {
      for (const corner of [0,1,3,0,3,2]) {
        data.set(center,p);
        data[p+3]=(corner&1)?1:-1;
        data[p+4]=(corner&2)?1:-1;
        data[p+5]=r;
        putRGB(p+6, (t>>16) | (t&0xff00) | ((t&255)<<16));
        p+=8;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
    for (const [name,offset] of [['position',0],['aux',12],['color',24],['dim',28]]) {
      const i=gl.getAttribLocation(program,name), normalized=offset>=24;
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,normalized?gl.UNSIGNED_BYTE:gl.FLOAT,normalized,32,offset);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE,gl.ONE);
    if (gl.getError()!==gl.NO_ERROR) throw Error('WebGL setup failed');

    // Prune groups of spatially adjacent triangles using bounding spheres.
    // A CPU ray hit test never blocks waiting for a GPU pixel readback.
    const groups=[];
    for (let start=0;start<mesh*8;start+=24*48) {
      const end=Math.min(mesh*8,start+24*48);
      const center=[],half=[];
      for (let j=0;j<3;j++) {
        let lo=Infinity,hi=-Infinity;
        for (let i=start+j;i<end;i+=8) {
          lo=Math.min(lo,data[i]); hi=Math.max(hi,data[i]);
        }
        center.push((lo+hi)/2);
        half.push((hi-lo)/2);
      }
      groups.push({start,end,center,r:Math.hypot(...half)});
    }
    let bx,by,bz,scale;
    const clock=u('clockTime');
    function draw(W,H,x,y,z,pixelsPerUnit,now) {
      if (W!==canvas.width) canvas.width=W;
      if (H!==canvas.height) canvas.height=H;
      bx=x; by=y; bz=z; scale=pixelsPerUnit;
      gl.viewport(0,0,W,H);
      gl.uniform1f(clock,(now*.005)%(Math.PI*4));
      gl.uniform3fv(right,x); gl.uniform3fv(up,y); gl.uniform3fv(eye,z);
      gl.uniform2f(zoom,scale*2/W,scale*2/H);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(glow,0);
      gl.drawArrays(gl.TRIANGLES,0,mesh);
      gl.uniform1i(glow,1);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLES,mesh,flares);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
    const axis=(b,a,i)=>b[0]*a[i]+b[1]*a[i+1]+b[2]*a[i+2];
    function pick(px,py) {
      if (!scale || px<0 || px>=canvas.width || py<0 || py>=canvas.height) return -1;
      const x=(Math.floor(px)+.5-canvas.width/2)/scale;
      const y=(canvas.height/2-Math.floor(py)-.5)/scale;
      let front=-Infinity,id=-1;
      for (const {start,end,center,r} of groups) {
        if (Math.abs(axis(bx,center,0)-x)>r || Math.abs(axis(by,center,0)-y)>r ||
            axis(bz,center,0)+r<front) continue;
        for (let i=start;i<end;i+=24) {
          const a=axis(bx,data,i),b=axis(by,data,i);
          const dx=axis(bx,data,i+8)-a,dy=axis(by,data,i+8)-b;
          const ex=axis(bx,data,i+16)-a,ey=axis(by,data,i+16)-b;
          const area=dx*ey-dy*ex;
          if (Math.abs(area)<1e-12) continue;
          const u=((x-a)*ey-(y-b)*ex)/area, v=(dx*(y-b)-dy*(x-a))/area;
          if (u<0 || v<0 || u+v>1) continue;
          const z=(1-u-v)*axis(bz,data,i)+u*axis(bz,data,i+8)+v*axis(bz,data,i+16);
          if (z>front) {front=z;id=ids[i/24];}
        }
      }
      return id;
    }
    canvas.dataset.renderer='webgl';
    return {draw,pick};
  } catch (error) {
    // The caller replaces this canvas with a fresh 2D canvas on failure.
    console.warn('WOONIVERSE uses the software renderer:',error);
    return null;
  }
};
