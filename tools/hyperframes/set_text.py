"""살까말까 오프닝 글자 바꾸기.
사용: python3 tools/hyperframes/set_text.py --q "가습기, <b>거실</b>에<br>둘 거예요?" --a "A 가열식" --b "B 초음파" --sub "나쁜 리뷰부터 걸러 봤어요" [--img-a 경로 --img-b 경로] [--keep-tag]
"""
import argparse, re, shutil, os
p = argparse.ArgumentParser()
p.add_argument('--q', required=True); p.add_argument('--a', required=True); p.add_argument('--b', required=True)
p.add_argument('--sub', default='나쁜 리뷰부터 걸러 봤어요')
p.add_argument('--img-a'); p.add_argument('--img-b'); p.add_argument('--keep-tag', action='store_true')
a = p.parse_args()
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'salkka')
f = os.path.join(d, 'index.html'); s = open(f, encoding='utf-8').read()
def put(id_, html):
    global s
    s = re.sub(r'(<div id="%s"[^>]*>)(.*?)(</div>)' % id_, lambda m: m.group(1) + html + m.group(3), s, count=1, flags=re.S)
put('q', a.q); put('la', a.a); put('lb', a.b); put('sub', a.sub)
for key, src in (('ia', a.img_a), ('ib', a.img_b)):
    if src:
        ext = os.path.splitext(src)[1]; dst = 'assets/%s%s' % (key, ext); shutil.copy(src, os.path.join(d, dst))
        put(key, '<img src="%s" style="max-width:100%%;max-height:100%%;object-fit:contain">' % dst)
if not a.keep_tag:
    s = re.sub(r'<div id="demo-tag".*?</div>\n?', '', s, flags=re.S)
open(f, 'w', encoding='utf-8').write(s); print('ok', f)
