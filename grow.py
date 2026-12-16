"""Draw the garden from seeds. Run with Python, Pillow and NumPy to regrow its artwork."""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ASSETS = Path(__file__).parent / "dist" / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)
TAU = math.tau


def rgb(a, b, t):
    return tuple(max(0, min(255, round(x + (y-x)*t))) for x, y in zip(a, b))


def blossom(seed, petals, base, rim, width, tilt):
    rng = random.Random(seed)
    size = 420
    im = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(im)
    cx, cy = 210, 240
    phase = rng.uniform(0, TAU)
    parts = []
    for i in range(petals):
        angle = phase + TAU*i/petals + rng.uniform(-.11,.11)
        parts.append((angle, rng.uniform(150,178), width*rng.uniform(.87,1.1), rng.uniform(0,TAU)))
    for a, length, breadth, phi in sorted(parts, key=lambda p: math.sin(p[0])):
        def point(t, u):
            # Broad scalloped rims, a pleated throat and a gently cupped edge.
            bell = math.sin(math.pi * t*.77)**.8
            r = 12 + length*t - (14*u*u + 3*math.cos(12*u+phi))*t**4
            side = u*breadth*bell + 8*t*t*math.sin(phi)
            fold = 5*math.cos(17*u+phi+t*2)*t + 8*u*u*bell
            height = 36*math.sin(math.pi*t*.86) + (18+17*math.sin(phi))*t*t + fold
            return (cx + r*math.cos(a)-side*math.sin(a),
                    cy + (r*math.sin(a)+side*math.cos(a))*tilt - height)
        ns, nt = 42, 29
        grid = [[point(j/nt,2*k/ns-1) for k in range(ns+1)] for j in range(nt+1)]
        for j in range(nt):
            t = (j+.5)/nt
            for k in range(ns):
                u = (k+.5)*2/ns-1
                rib = math.cos(19*u + t*2 + phi)
                shade = .19 + .61*t + .095*rib + .06*math.cos(45*u+2*t) - .12*u*u
                shade += .10*(-math.cos(a)) + .065*math.sin(phi)
                color = rgb(base, rim, shade)
                d.polygon([grid[j][k],grid[j+1][k],grid[j+1][k+1],grid[j][k+1]], fill=color)
        for vein in range(23):
            u = rng.uniform(-.96,.96)
            end = rng.uniform(.61,.98)
            line = [point(.14+(end-.14)*n/23, u+.018*math.sin(n/8+phi)) for n in range(24)]
            d.line(line,fill=rgb(base,rim,.42+u*.08),width=1)
        d.line(grid[-1], fill=rgb(base,rim,.92), width=2)
    rad = 22 if petals < 12 else 29
    d.ellipse((cx-rad,cy-rad*tilt-8,cx+rad,cy+rad*tilt-6),fill=(94,40,27))
    for i in range(470):
        a = TAU*i*.61803398875
        radius = rad*math.sqrt((i+.5)/470)
        x, y = cx+radius*math.cos(a),cy+tilt*radius*math.sin(a)-9-5*(1-radius/rad)
        color = rgb((131,54,20),(255,218,117),rng.uniform(.1,1))
        d.ellipse((x-1.4,y-2,x+1.4,y+1),fill=color)
    return im.resize((270,270),Image.Resampling.LANCZOS)


def scenery(dawn):
    seed = 39
    rng = np.random.default_rng(seed)
    w, h = 1824, 1080
    y,x = np.mgrid[:h,:w]
    u,v = x/w,y/h
    colors = [(8,14,40),(28,34,74),(80,65,103),(175,119,135),(77,62,93)] if not dawn else [(43,37,83),(128,84,122),(240,157,139),(255,213,149),(138,113,126)]
    sky = np.stack([np.interp(v,[0,.24,.41,.56,1],[c[k] for c in colors]) for k in range(3)],axis=-1)
    def noise(nx,ny):
        arr = rng.integers(0,255,(ny,nx),dtype=np.uint8)
        return np.asarray(Image.fromarray(arr).resize((w,h),Image.Resampling.BICUBIC)).astype(float)/255-.5
    cloud = noise(13,12)*.55 + noise(43,48)*.3 + noise(110,140)*.15
    band = np.exp(-((v-(.33-.22*u+.05*np.sin(6*u)))/.115)**2)
    mist = np.maximum(0,cloud+.14)*band
    sky += mist[:,:,None] * np.array([56,37,70])
    sky += cloud[:,:,None] * np.exp(-((v-.46)/.12)**2)[:,:,None]*29
    sx, sy = (.78,.265) if not dawn else (.68,.46)
    dist = ((u-sx)**2 + ((v-sy)*h/w)**2)
    sky += np.exp(-dist/.011)[:,:,None]*np.array([15,10,13] if not dawn else [63,39,14])
    sky += rng.normal(0,1.5,(h,w,1))
    image = Image.fromarray(np.uint8(np.clip(sky,0,255)))
    d = ImageDraw.Draw(image)
    for n in range(2250 if not dawn else 140):
        px, py = int(rng.uniform(0,w)), int(rng.uniform(0,h*.50))
        b = rng.uniform(.12,.75)*(1-py/h)**1.7
        c = rgb(image.getpixel((px,py)),(250,231,211),b)
        d.point((px,py),fill=c)
        if n%29==0:
            d.ellipse((px-1,py-1,px+1,py+1),fill=c)
    # The crescent is cut from its own luminous layer, retaining stars around it.
    moon = Image.new("RGBA",image.size)
    md = ImageDraw.Draw(moon)
    mx,my = int(w*sx),int(h*sy)
    radius = 26 if not dawn else 34
    md.ellipse((mx-radius,my-radius,mx+radius,my+radius),fill=(255,232,188,246))
    if not dawn:
        md.ellipse((mx-radius-8,my-radius-9,mx+radius-2,my+radius-4),fill=(0,0,0,0))
    image.paste(moon,mask=moon.getchannel("A"))
    d = ImageDraw.Draw(image)
    for layer in range(6):
        freq = 12+layer*3
        ridge = np.zeros(w)
        for octave,amp in [(1,1),(2,.34),(4,.14),(8,.06)]:
            ridge += np.interp(np.arange(w),np.linspace(0,w,freq*octave),rng.uniform(-1,1,freq*octave))*amp
        yy = h*(.494+layer*.020 + .024*ridge + .022*np.sin(u[0]*5+layer*.47))
        c = rgb((132,103,137) if not dawn else (206,154,147),(29,37,54) if not dawn else (69,71,78),layer/5)
        d.polygon([(0,h)]+list(zip(range(w),yy.astype(int)))+[(w,h)],fill=c)
    # Fine flecks of faraway flowers merge into coloured drifts on the hills.
    for i in range(42000):
        px = rng.uniform(0,w)
        s = rng.random()**1.7
        py = h*(.611+.011*math.sin(px/w*10)+s*.39)
        patch = .5+.5*math.sin(px/w*23+s*12+math.sin(s*23)*2)
        tone = rgb((77,73,102),(171,111,146),patch) if not dawn else rgb((103,111,93),(217,152,121),patch)
        c = rgb((35,44,55),tone,rng.uniform(.25,.95))
        d.line((px,py,px+1+s*4,py-s*3),fill=c,width=1+int(s*1.4))
    image.save(ASSETS / ("sunrise.webp" if dawn else "moonrise.webp"),quality=90)


if __name__ == "__main__":
    palette = [
        (8,(115,23,65),(255,186,191),65,.75),
        (7,(141,36,45),(255,165,114),75,.61),
        (9,(105,42,105),(239,177,244),54,.83),
        (16,(120,88,98),(255,243,211),31,.76),
        (7,(152,67,28),(255,221,121),69,.7),
        (8,(117,26,68),(255,124,165),63,.60),
        (10,(56,52,114),(177,171,255),47,.70),
    ]
    atlas = Image.new("RGBA",(270*len(palette),540))
    for col, spec in enumerate(palette):
        for row in range(2):
            atlas.paste(blossom(100+col+row*31,*spec),(col*270,row*270))
    atlas.save(ASSETS/"blossoms.webp",lossless=True,method=4)
    for dawn in [False,True]:
        scenery(dawn)
