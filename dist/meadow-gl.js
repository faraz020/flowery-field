// Instanced botanical sprites and a ground mesh share one camera and terrain.
// Plant records arrive in back-to-front order for translucent petal edges.
function meadowRenderer(canvas, cards, plants, landscape) {
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:false,premultipliedAlpha:true});
  if(!gl)return null;
  const projection=`
    uniform vec4 camera; // world x, height, z, heading
    uniform vec4 lens;   // horizontal scale, vertical scale, horizon, time
    vec4 project(vec3 pos){
      vec3 p=pos-camera.xyz;
      vec2 facing=vec2(sin(camera.w),cos(camera.w));
      float depth=dot(p.xz,facing);
      return vec4(dot(p.xz,vec2(facing.y,-facing.x))*lens.x,
                  p.y*lens.y+depth*lens.z,depth-.5,depth);
    }`;
  function program(vertex,fragment){
    const p=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,"#version 300 es\nprecision highp float;\n"+source);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return {id:p,camera:gl.getUniformLocation(p,"camera"),lens:gl.getUniformLocation(p,"lens"),sun:gl.getUniformLocation(p,"sun")};
  }
  function buffer(data){
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b;
  }
  function attr(slot,num,stride=0,offset=0,divisor=0){
    gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,num,gl.FLOAT,false,stride,offset);gl.vertexAttribDivisor(slot,divisor);
  }
  const field=program(`
    layout(location=0) in vec2 corner;
    layout(location=1) in vec4 plant;
    layout(location=2) in vec3 variety;
    out vec2 uv; out float depth; uniform vec2 atlasSize;
    ${projection}
    void main(){
      float tip=corner.y;
      float sway=.034*sin(lens.w*.84+plant.x*.32+plant.z*.14)+.018*sin(lens.w*1.43+variety.y);
      vec4 pos=project(plant.xyz+vec3(0.,plant.w*tip,0.));
      pos.x+=((corner.x-.5)*.5833-tip*(variety.z+sway))*plant.w*lens.x;
      gl_Position=pos;depth=pos.w;
      vec2 cell=vec2(mod(variety.x,9.),floor(variety.x/9.));
      uv=(cell+mix(vec2(.003),vec2(.997),vec2(corner.x,1.-tip)))/atlasSize;
    }`,`
    in vec2 uv; in float depth; uniform sampler2D flowers; uniform float sun; out vec4 color;
    void main(){
      vec4 bloom=texture(flowers,uv);if(bloom.a<.012)discard;
      vec3 haze=mix(vec3(.40,.34,.51),vec3(.84,.62,.52),sun);
      float mist=.69*(1.-exp(-max(0.,depth-12.)*.008));
      color=vec4(mix(bloom.rgb*mix(vec3(.90,.90,1.02),vec3(1.12,1.03,.93),sun),haze*bloom.a,mist),bloom.a);
    }`);
  const soil=program(`
    layout(location=0) in vec3 point; layout(location=1) in float trail;
    out vec2 world; out float depth; out float trailX;
    ${projection}
    void main(){gl_Position=project(point);world=point.xz;depth=gl_Position.w;trailX=trail;}`,`
    in vec2 world; in float depth; in float trailX; uniform float sun; out vec4 color;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.43,27.17)))*4375.328);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      float clump=noise(world*.27),fine=noise(world*2.6);
      float grass=clump*.47+fine*.26+.17*sin(world.x*.25+world.y*.09);
      vec3 meadow=mix(vec3(.12,.18,.19),vec3(.32,.38,.27),grass+sun*.27);
      float path=1.-smoothstep(.59,1.52,abs(world.x-trailX)+(clump-.5)*.68);
      vec3 pathColor=mix(vec3(.36,.31,.34),vec3(.62,.48,.36),sun)*(.82+.22*fine);
      vec3 haze=mix(vec3(.42,.35,.5),vec3(.81,.61,.54),sun);
      color=vec4(mix(mix(meadow,pathColor,path),haze,.77*(1.-exp(-max(depth,0.)*.007))),1.);
    }`);
  const earth=gl.createVertexArray();gl.bindVertexArray(earth);
  const mesh=[], step=3;
  function point(x,z){mesh.push(x,landscape.heightAt(x,z),z,landscape.pathX(z));}
  for(let z=-6;z<landscape.length+3;z+=step){
    for(let x=-landscape.width/2;x<landscape.width/2;x+=step){
      point(x,z);point(x+step,z);point(x,z+step);
      point(x+step,z);point(x+step,z+step);point(x,z+step);
    }
  }
  buffer(mesh);attr(0,3,16);attr(1,1,16,12);
  const rows=Math.ceil(cards.length/9);
  const atlas=document.createElement("canvas"),large=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096;
  const tileW=large?280:192,tileH=large?480:256;
  atlas.width=tileW*9;atlas.height=tileH*rows;
  const g=atlas.getContext("2d");
  cards.forEach((card,i)=>g.drawImage(card,(i%9)*tileW,Math.floor(i/9)*tileH,tileW,tileH));
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.useProgram(field.id);gl.uniform2f(gl.getUniformLocation(field.id,"atlasSize"),9,rows);
  function plantOrder(reverse){
    const bed=gl.createVertexArray();gl.bindVertexArray(bed);
    buffer([0,0,1,0,0,1,1,1]);attr(0,2);
    const records=new Float32Array(plants.length*7);
    plants.forEach((p,i)=>records.set([p.x,p.y,p.z,p.tall,p.card,p.wave,p.lean],(reverse?plants.length-1-i:i)*7));
    buffer(records);attr(1,4,28,0,1);attr(2,3,28,16,1);return bed;
  }
  const forward=plantOrder(false),backward=plantOrder(true);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0,0,0,0);
  return function render(view){
    gl.viewport(0,0,canvas.width,canvas.height);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    function use(p){
      gl.useProgram(p.id);gl.uniform4f(p.camera,view.x,view.eye,view.z,view.yaw);
      gl.uniform4f(p.lens,2*view.focal/view.width,2*view.focal/view.height,1-2*view.horizon,view.time);
      gl.uniform1f(p.sun,view.sun);
    }
    use(soil);gl.bindVertexArray(earth);gl.drawArrays(gl.TRIANGLES,0,mesh.length/4);
    gl.depthMask(false);use(field);gl.bindVertexArray(Math.cos(view.yaw)>=0?forward:backward);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,plants.length);
  };
}
