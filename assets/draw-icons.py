import base64
from playwright.sync_api import sync_playwright
def ski(rot,col,edge,cy=212): # a ski seen from above: slim, waisted, the tip turned up
    return f'<g transform="translate(256 {cy}) rotate({rot})"><path d="M-15 226 L-13 20 L-17 -150 C-17 -196 -9 -232 0 -240 C9 -232 17 -196 17 -150 L13 20 L15 226 Q0 234 -15 226Z" fill="{col}" stroke="#0b1522" stroke-width="16" stroke-linejoin="round" paint-order="stroke"/><path d="M0 -160V212" stroke="{edge}" stroke-width="4" stroke-linecap="round"/><path d="M-14 -178h28" stroke="{edge}" stroke-width="7"/></g>'
def disc(cy,k): return f'<g transform="translate(256 {cy}) scale({k})"><circle r="94" fill="#0b1522"/><circle r="80" fill="#fff"/><circle r="57" fill="#0b1522"/><circle r="33" fill="none" stroke="#fff" stroke-width="8"/><circle r="13" fill="#e23a45"/></g>'
dots=''.join(f'<circle cx="{256+(i-2)*66}" cy="444" r="25" fill="{"#f4b52c" if i==4 else "#ffffff"}"/>' for i in range(5))
art=ski(-45,"#ffffff","#b9c9da")+ski(45,"#f4b52c","#a8730c")+disc(212,.98)+f'<rect x="80" y="406" width="352" height="76" rx="38" fill="#0b1522"/>{dots}'
tiny=ski(-45,"#ffffff","#ffffff",256)+ski(45,"#f4b52c","#f4b52c",256)+'<g transform="translate(256 256) scale(1.5)"><circle r="94" fill="#0b1522"/><circle r="80" fill="#fff"/><circle r="50" fill="#0b1522"/><circle r="18" fill="#fff"/></g>'
defs='<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b7fc4"/><stop offset="1" stop-color="#123a63"/></linearGradient></defs>'
snow='<path d="M0 352 96 262l58 50 74-86 92 104 70-66 122 118v130H0z" fill="#ffffff" opacity=".13"/>'
def svg(r,k=1,art=art): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{defs}<clipPath id="c"><rect width="512" height="512" rx="{r}"/></clipPath><g clip-path="url(#c)"><rect width="512" height="512" fill="url(#g)"/>{snow}<g transform="translate({256*(1-k)} {256*(1-k)}) scale({k})">{art}</g></g></svg>'
open('assets/icon.svg','w').write(svg(112,.96))
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page()
    for n,s,v in [('favicon',64,svg(112,.98,tiny)),('icon-192',192,svg(112,.96)),('icon-512',512,svg(112,.96)),('icon-maskable-512',512,svg(0,.8)),('apple-touch-icon',180,svg(0,.92))]:
        g.set_viewport_size({'width':s,'height':s}); g.set_content(f'<body style="margin:0;background:none"><div style="width:{s}px;height:{s}px">{v}</div></body>'); g.screenshot(path=f'assets/{n}.png',omit_background=True)
    g.set_viewport_size({'width':900,'height':300}); im=lambda f,s:f'<img style="margin:12px;vertical-align:middle" width={s} src="data:image/png;base64,{base64.b64encode(open("assets/"+f,"rb").read()).decode()}">'
    g.set_content('<body style="margin:0;background:#dfe5ec">'+im('icon-512.png',256)+im('icon-maskable-512.png',128)+im('apple-touch-icon.png',90)+im('icon-192.png',48)+im('favicon.png',32)+im('favicon.png',16)+'</body>'); g.screenshot(path='/tmp/icons.png')
