// The television camera itself: a long lens with one plane in focus, soft contact shadows, light that glows a little, film colours.
import * as T from 'three';
/* One dot whose colour is not a number would turn into a black square of thirty dots and more, because the glow and the blur read smaller copies of the picture.
   So no material may hand one on: such a dot gets the plain colour of the thing, and nothing is brighter than the copies can hold. The test looks at the bits,
   since some graphics chips leave out comparisons with "not a number". */
const SOUND = `
{uvec3 nb=floatBitsToUint(gl_FragColor.rgb)&uvec3(0x7f800000u);if(nb.r==0x7f800000u||nb.g==0x7f800000u||nb.b==0x7f800000u){uvec3 db=floatBitsToUint(diffuseColor.rgb)&uvec3(0x7f800000u);gl_FragColor.rgb=db.r==0x7f800000u||db.g==0x7f800000u||db.b==0x7f800000u?vec3(.3):diffuseColor.rgb*.6;}gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,64.);}
`;
{ const c = T.ShaderChunk as unknown as Record<string, string>; if (!c.opaque_fragment.includes(SOUND)) c.opaque_fragment += SOUND; }
/** The scene is drawn into a picture with its depth first; this lays it on the screen the way a broadcast lens would see it. */
export class Lens {
  private rt: T.WebGLRenderTarget; private q: T.Mesh; private s = new T.Scene(); private c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); private m: T.ShaderMaterial; private n = 0;
  constructor(private r: T.WebGLRenderer, private small: boolean, night: boolean) {
    const d = new T.DepthTexture(4, 4); d.type = T.UnsignedIntType;
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: d, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
    this.m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, defines: { TAPS: small ? 10 : 22, AO: small ? 0 : 16 },
      uniforms: { t: { value: this.rt.texture }, z: { value: d }, rect: { value: new T.Vector4() }, px: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, tanv: { value: new T.Vector2() }, sh: { value: new T.Vector2() }, foc: { value: 10 }, ap: { value: 0 }, seed: { value: 0 }, ex: { value: 1 }, sunv: { value: new T.Vector3() }, haze: { value: 0 }, night: { value: night ? 1 : 0 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D t;uniform highp sampler2D z;uniform vec4 rect;uniform vec2 px,nf,tanv,sh;uniform float foc,ap,seed,ex,night,haze;uniform vec3 sunv;
float lin(vec2 u){float d=texture2D(z,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x));}
vec2 at(vec2 u){return clamp(rect.xy+u*rect.zw,rect.xy+px*.5,rect.xy+rect.zw-px*.5);}
// a dot that is not a number, should one ever come through, is left out
vec3 ok(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return b.r==0x7f800000u||b.g==0x7f800000u||b.b==0x7f800000u?vec3(0.):c;}
float ign(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// what is in front of the plane stays easier to read than the background
float coc(float d){float k=ap*(d-foc)/max(d,.3);return clamp(k<0.?k*.4:k,-1.,1.);}
vec3 pos(vec2 u,float d){return vec3(((u*2.-1.)+sh)*tanv*d,-d);}
vec3 aces(vec3 c){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(b*c,0.,1.);}
void main(){vec2 u=at(v);float d=lin(u),r0=.5,k=coc(d);vec3 col=ok(texture2D(t,u).rgb);
// broadcast cameras draw every edge a little harder than the eye does
{vec3 nb=ok(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25;nb=min(nb,col*1.35+.02);col=max(vec3(0.),col+clamp((col-nb)*.6,-.09,.09));}
#if AO > 0
float ao=0.;if(d<70.){vec3 p=pos(v,d),dx=dFdx(p),dy=dFdy(p),n=cross(dx,dy);n*=inversesqrt(max(dot(n,n),1e-30));float R=min(.55,.012*d+.3),rp=R/(d*tanv.y*2.);if(rp*rect.w>px.y*3.){for(int i=0;i<AO;i++){float f=(float(i)+r0)/float(AO),a=float(i)*2.39996;vec2 o=vec2(cos(a)*tanv.y/tanv.x,sin(a))*rp*sqrt(f)*1.;vec2 w=v+o;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)continue;vec3 q=pos(w,lin(at(w)))-p;float l=length(q);ao+=max(0.,dot(q,n)/max(l,.001)-.12)*smoothstep(R*2.2,R*.4,l);}ao=clamp(ao/float(AO)*2.1,0.,.75)*smoothstep(70.,35.,d);}}
col*=1.-ao*vec3(1.,.93,.82);
#endif

#if TAPS > 0
float mx0=${small ? '7.' : '13.'}*rect.w/px.y/900.;float mx=mx0,wmx=abs(k)*mx;for(int i=0;i<6;i++){float a=float(i)*1.0472;float dd=lin(clamp(u+vec2(cos(a),sin(a))*mx*.8*px,rect.xy+px*.5,rect.xy+rect.zw-px*.5));if(dd<d)wmx=max(wmx,abs(coc(dd))*mx);}if(wmx>.6){vec3 s=col;float w=1.;for(int i=0;i<TAPS;i++){float f=(float(i)+.5)/float(TAPS),a=float(i)*2.39996,rr=sqrt(f)*max(1.5,wmx);vec2 o=vec2(cos(a),sin(a))*rr*px,uu=clamp(u+o,rect.xy+px*.5,rect.xy+rect.zw-px*.5);float e=lin(uu),ke=coc(e),m=e>d+.3?min(abs(ke),abs(k)):abs(ke);float g=smoothstep(rr-.7,rr+.5,m*mx);vec3 c=ok(textureLod(t,uu,max(0.,log2(max(1.,m*mx*.5)))).rgb);float hi=1.+min(3.,max(0.,dot(c,vec3(.33))-1.1));s+=c*g*hi;w+=g*hi;}col=s/w;}
#endif
// cold air full of light: towards the sun everything far away swims in it
if(haze>0.){vec3 ray=normalize(vec3(((v*2.-1.)+sh)*tanv,-1.));float sd=max(0.,dot(ray,sunv)),air=1.-exp(-min(d,1600.)/380.);col+=haze*air*(pow(sd,5.)*.17+pow(sd,34.)*.3)*vec3(1.,.9,.74);}
vec3 gl=vec3(0.);for(int i=0;i<4;i++){vec2 o=(vec2(i==1||i==3?1.:-1.,i>1?1.:-1.)*.5)*px*32.;gl+=ok(textureLod(t,clamp(u+o,rect.xy+px*24.,rect.xy+rect.zw-px*24.),5.).rgb);}gl*=.25;col+=max(gl-mix(.95,.5,night),0.)*mix(.1,.3,night)+gl*.018;
col*=ex;col=aces(col/.6);float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,mix(1.06,1.1,night));col=max(col,0.);col=mix(col,col*col*(3.-2.*col),.16);col=pow(max(col,0.),vec3(.97,.985,1.));
vec2 e=v-.5;col*=1.-dot(e,e)*.26;gl_FragColor=sRGBTransferOETF(vec4(max(col,0.),1.));gl_FragColor.rgb+=(ign(gl_FragCoord.xy*1.7+seed*11.3)-.5)*.011;}` });
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.s.add(this.q);
  }
  /** For slower machines: the colours and the clean edges stay, the blur and the contact shadows go. */
  get full() { return !!this.m.defines.TAPS; }
  lite() { if (!this.m.defines.TAPS) return false; this.m.defines.TAPS = this.m.defines.AO = 0; this.m.needsUpdate = true; return true; }
  size(w: number, h: number) { if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); }
  /** Draws one picture into its corner of the screen. x, y, w, h in CSS pixels from the bottom left; focus in metres. */
  /** the direction of the sun in the world, and how much its light hangs in the air */ sun = new T.Vector3(-0.55, 0.46, 0.6).normalize(); haze = 0;
  draw(scene: T.Scene, cam: T.PerspectiveCamera, x: number, y: number, w: number, h: number, focus: number, wide = 1) {
    const r = this.r, p = r.getPixelRatio(), W = this.rt.width, H = this.rt.height, X = Math.floor(x * p), Y = Math.floor(y * p), Q = Math.floor(w * p), Z = Math.floor(h * p), u = this.m.uniforms;
    this.rt.viewport.set(X, Y, Q, Z); this.rt.scissor.set(X, Y, Q, Z); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null);
    u.rect.value.set(X / W, Y / H, Q / W, Z / H); u.px.value.set(1 / W, 1 / H); u.nf.value.set(cam.near, cam.far); const e = cam.projectionMatrix.elements; u.tanv.value.set(1 / e[0], 1 / e[5]); u.sh.value.set(e[8], e[9]); u.foc.value = focus; u.haze.value = this.haze; u.sunv.value.copy(this.sun).transformDirection(cam.matrixWorldInverse); u.seed.value = this.n++ % 64; u.ex.value = r.toneMappingExposure;
    // how much of the picture a point far behind is smeared over: a big sensor, the lens nearly open
    const f = 0.024 / (2 * Math.tan((cam.fov * Math.PI) / 360)); u.ap.value = Math.min(1, ((f / 2.4) * (f / 0.024)) / Math.max(1, focus) * 62) * wide;
    r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.setScissorTest(true); r.render(this.s, this.c);
  }
  dispose() { this.rt.dispose(); this.rt.depthTexture?.dispose(); this.m.dispose(); this.q.geometry.dispose(); }
}
