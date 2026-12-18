"""Uso: python gerar_pacote.py PASTA_DO_JOGO [quadros.json] [--recorte E,T,D,B]
Gera tex.js e entrega/ (zip; com os quadros, tambem icone, previa e folha de quadros)."""
import argparse, base64, io, json, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument('jogo', type=Path)
ap.add_argument('quadros', type=Path, nargs='?')
ap.add_argument('--recorte', default='60,340,660,940', help='area do icone no quadro 720x1280')
a = ap.parse_args()
jogo = a.jogo.resolve()
web, out = jogo / 'web', jogo / 'entrega'
if not (web / 'index.html').is_file():
    sys.exit(f'faltou {web / "index.html"}')
out.mkdir(exist_ok=True)

paths = {f.stem: f'./tex/{f.name}' for f in sorted((web / 'tex').glob('*.png'))}
(web / 'tex.js').write_text('window.TEX_PATHS = ' + json.dumps(paths) + ';\n', encoding='utf-8')

zp = out / f'{jogo.name}.zip'
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(web.rglob('*')):
        if f.is_file() and not f.name.startswith('.'):
            z.write(f, f.relative_to(web).as_posix())
if zp.stat().st_size > 8 * 1024 * 1024:
    sys.exit(f'{zp.name} passou de 8 MB: reduza as imagens')
if (web / 'index.html').stat().st_size > 1024 * 1024:
    sys.exit('index.html passou de 1 MB')
print(zp, round(zp.stat().st_size / 1024), 'KB')

if a.quadros:
    from PIL import Image
    data = json.loads(a.quadros.read_text(encoding='utf-8'))
    if isinstance(data, str):          # some tools save the result as a JSON string
        data = json.loads(data)
    jpgs = [base64.b64decode(b) for b in data]
    if not 150 <= len(jpgs) <= 300:
        sys.exit(f'a previa precisa de 5 a 10 s (150 a 300 quadros); vieram {len(jpgs)}')
    box = tuple(int(v) for v in a.recorte.split(','))
    Image.open(io.BytesIO(jpgs[0])).crop(box).resize((512, 512), Image.LANCZOS).convert('RGB').save(out / 'icone-512.png')
    sheet = Image.new('RGB', (5 * 216, 384))
    for n in range(5):
        i = n * (len(jpgs) - 1) // 4
        sheet.paste(Image.open(io.BytesIO(jpgs[i])).resize((216, 384), Image.LANCZOS), (n * 216, 0))
    sheet.save(out / 'quadros.png')
    tmp = Path(tempfile.mkdtemp())
    try:
        for i, jpg in enumerate(jpgs):
            (tmp / f'{i:04d}.jpg').write_bytes(jpg)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', str(tmp / '%04d.jpg'),
                        '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', str(len(jpgs) / 30),
                        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart',
                        str(out / 'previa-720x1280.mp4')], check=True)
    finally:
        shutil.rmtree(tmp)
    print('icone, previa e quadros em', out)
