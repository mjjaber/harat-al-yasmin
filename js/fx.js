// Final image: soft contact shading, glow, film-like tone and colour. Falls back to a plain render on old devices.
const FX = renderer => {
  const T = THREE, ok = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (uniforms, f) => new T.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader: 'varying vec2 u;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });
  const U = v => ({ value: v }), half = () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false });
  let main, state = { ao: true, on: ok };
  const make = samples => { if (main) { main.depthTexture.dispose(); main.dispose(); } main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples }); main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); };
  const b = [half(), half(), half(), half()], ao = [half(), half()];
  const mAO = mat({ d: U(null), pi: U(new T.Matrix4()), p: U(new T.Matrix4()), px: U(new T.Vector2()) }, `
    uniform sampler2D d;uniform mat4 pi,p;uniform vec2 px;
    vec3 P(vec2 c){vec4 q=pi*vec4(c*2.-1.,texture2D(d,c).x*2.-1.,1.);return q.xyz/q.w;}
    void main(){vec3 o=P(u);if(o.z<-55.){gl_FragColor=vec4(1.);return;}
      vec3 r=P(u+vec2(px.x,0.)),l=P(u-vec2(px.x,0.)),t=P(u+vec2(0.,px.y)),b=P(u-vec2(0.,px.y));
      vec3 dx=abs(r.z-o.z)<abs(l.z-o.z)?r-o:o-l,dy=abs(t.z-o.z)<abs(b.z-o.z)?t-o:o-b;vec3 n=normalize(cross(dx,dy));
      float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,s=0.,R=clamp(.62*p[1][1]/-o.z*.5,.006,.16);vec2 k=vec2(p[0][0]/p[1][1],1.);
      for(int i=0;i<11;i++){float f=(float(i)+.6)/11.;a+=2.4;vec3 v=P(u+vec2(cos(a),sin(a))*k*R*f)-o;float q=dot(v,v);s+=max(0.,dot(v,n)-.025+.002*o.z)/(q+.06)*smoothstep(1.4,.2,q);}
      gl_FragColor=vec4(vec3(clamp(1.-s*.115,0.,1.)),1.);}`);
  const mBlurAO = mat({ t: U(null), px: U(new T.Vector2()) }, 'uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++)s+=texture2D(t,u+(vec2(x,y)-.5)*px).x;gl_FragColor=vec4(s/16.);}');
  const mBright = mat({ t: U(null), px: U(new T.Vector2()), k: U(1) }, 'uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)*2.-1.);c+=min(texture2D(t,u+o*px).rgb,vec3(9.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(k,k+.9,l),1.);}');
  const mBlur = mat({ t: U(null), d: U(new T.Vector2()) }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.196;c+=(texture2D(t,u+d*1.41).rgb+texture2D(t,u-d*1.41).rgb)*.297;c+=(texture2D(t,u+d*3.29).rgb+texture2D(t,u-d*3.29).rgb)*.0945;c+=(texture2D(t,u+d*5.18).rgb+texture2D(t,u-d*5.18).rgb)*.0104;gl_FragColor=vec4(c,1.);}');
  const mEnd = mat({ t: U(null), a: U(null), b1: U(null), b2: U(null), ry: U(null), sf: U(null), dp: U(null), rc: U(new T.Vector3()), nf: U(new T.Vector4()), px: U(new T.Vector2()), ex: U(1), ao: U(1), glow: U(.5), tint: U(new T.Vector3(1, 1, 1)) }, `
    uniform sampler2D t,a,b1,b2,ry,sf,dp;uniform float ex,ao,glow;uniform vec3 tint,rc;uniform vec4 nf;uniform vec2 px;
    void main(){vec3 c=texture2D(t,u).rgb;vec3 m=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25;c=max(vec3(0.),c+clamp((c-m)*.45,-.09,.09));
      if(nf.z>.01){float z=nf.x*nf.y/(nf.y-texture2D(dp,u).x*(nf.y-nf.x));c=mix(c,texture2D(sf,u).rgb,nf.z*smoothstep(nf.w+.7,nf.w+4.,z));}float o=mix(1.,texture2D(a,u).x,ao);c*=mix(vec3(o*o*.55+o*.45,o*o*.5+o*.5,o),vec3(o),.4);
      c+=(texture2D(b1,u).rgb*.55+texture2D(b2,u).rgb*.75)*glow+texture2D(ry,u).rgb*rc;c*=ex*tint;
      c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);
      vec2 q=u-.5;c*=1.-dot(q,q)*.42;c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}`);
  const mRay = mat({ t: U(null), d: U(null), s: U(new T.Vector2()) }, 'uniform sampler2D t,d;uniform vec2 s;void main(){vec2 v=(s-u)/22.*.85;vec2 p=u+v*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);float k=1.;for(int i=0;i<22;i++){if(texture2D(d,p).x>.99999)c+=min(texture2D(t,p).rgb,vec3(2.5))*k;p+=v;k*=.95;}float r=length((s-u)*vec2(.8,1.));gl_FragColor=vec4(c/22.*smoothstep(1.1,.05,r),1.);}');
  const mSoft = mat({ t: U(null), px: U(new T.Vector2()) }, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);float a=0.;for(int i=0;i<18;i++){a+=2.4;float r=sqrt((float(i)+.5)/18.);c+=min(texture2D(t,u+vec2(cos(a),sin(a))*r*px).rgb,vec3(6.));}gl_FragColor=vec4(c/18.,1.);}');
  const ray = half(), soft = half(), S3 = new T.Vector3(), film = { sun: new T.Vector3(0, 1, 0), rays: 0, color: new T.Color(), dof: 0, focus: 2 };
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
  const size = new T.Vector2(); if (ok) make(4);
  return {
    ok, film, look: mEnd.uniforms, bright: mBright.uniforms.k,
    quality(high) { state.ao = high; if (ok) { make(high ? 4 : 2); this.resize(); } },
    resize() { if (!ok) return; renderer.getDrawingBufferSize(size); const w = size.x, h = size.y; main.setSize(w, h); ray.setSize(w >> 2, h >> 2); soft.setSize(w >> 1, h >> 1); ao.forEach(r => r.setSize(w >> 1, h >> 1)); b.forEach((r, i) => r.setSize(w >> (i < 2 ? 2 : 4), h >> (i < 2 ? 2 : 4))); },
    render(scene, cam) {
      if (!ok) { renderer.setRenderTarget(null); renderer.render(scene, cam); return; }
      renderer.setRenderTarget(main); renderer.render(scene, cam); const w = size.x, h = size.y;
      if (state.ao) { const q = mAO.uniforms; q.d.value = main.depthTexture; q.pi.value.copy(cam.projectionMatrixInverse); q.p.value.copy(cam.projectionMatrix); q.px.value.set(2 / w, 2 / h); pass(mAO, ao[0]); mBlurAO.uniforms.t.value = ao[0].texture; mBlurAO.uniforms.px.value.set(2 / w, 2 / h); pass(mBlurAO, ao[1]); }
      mBright.uniforms.t.value = main.texture; mBright.uniforms.px.value.set(1.5 / w, 1.5 / h); pass(mBright, b[0]);
      const blur = (from, to, x, y) => { mBlur.uniforms.t.value = from.texture; mBlur.uniforms.d.value.set(x, y); pass(mBlur, to); };
      blur(b[0], b[1], 4 / w, 0); blur(b[1], b[0], 0, 4 / h); blur(b[0], b[2], 16 / w, 0); blur(b[2], b[3], 0, 16 / h); blur(b[3], b[2], 26 / w, 0); blur(b[2], b[3], 0, 26 / h);
      const e = mEnd.uniforms; let rk = 0; if (state.ao && film.rays > .01) { S3.copy(film.sun).transformDirection(cam.matrixWorldInverse); if (S3.z < -.05) { S3.copy(film.sun).multiplyScalar(300).add(cam.position).project(cam); const off = Math.max(Math.abs(S3.x), Math.abs(S3.y)); rk = film.rays * Math.min(1, Math.max(0, (1.9 - off) / .8)); if (rk > .01) { const q = mRay.uniforms; q.t.value = main.texture; q.d.value = main.depthTexture; q.s.value.set(S3.x * .5 + .5, S3.y * .5 + .5); pass(mRay, ray); } } }
      const dof = state.ao ? film.dof : 0; if (dof > .01) { mSoft.uniforms.t.value = main.texture; mSoft.uniforms.px.value.set(.012 * h / w, .012); pass(mSoft, soft); } e.ry.value = ray.texture; e.rc.value.set(film.color.r * rk, film.color.g * rk, film.color.b * rk); e.sf.value = soft.texture; e.dp.value = main.depthTexture; e.nf.value.set(cam.near, cam.far, dof, film.focus); e.px.value.set(1 / w, 1 / h);
       e.t.value = main.texture; e.a.value = ao[1].texture; e.ao.value = state.ao ? 1 : 0; e.b1.value = b[0].texture; e.b2.value = b[3].texture; pass(mEnd, null);
    }
  };
};
