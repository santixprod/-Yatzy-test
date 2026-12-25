# шрифты тем: python tools/kitfont.py <папка с ttf Google Fonts (OFL)> → ae/kit/f-<имя>.woff2 (кириллица, латиница, цифры)
import sys, subprocess, os
F = dict(dela='DelaGothicOne-Regular', comf='Comfortaa%5Bwght%5D', russo='RussoOne-Regular', kurale='Kurale-Regular', balsa='BalsamiqSans-Bold', lobster='Lobster-Regular', philo='Philosopher-Bold', pacif='Pacifico-Regular', yeseva='YesevaOne-Regular', play='PlayfairDisplay%5Bwght%5D', tektur='Tektur%5Bwdth,wght%5D', exo='Exo2%5Bwght%5D')
FIX = dict(comf=['wght=700'], play=['wght=800'], tektur=['wght=700', 'wdth=100'], exo=['wght=800'])
out = os.path.dirname(os.path.abspath(__file__)) + '/../ae/kit/'
for k, f in F.items():
    src = f'{sys.argv[1]}/{f}.ttf'
    if k in FIX: subprocess.run([sys.executable, '-m', 'fontTools.varLib.instancer', src, *FIX[k], '-q', '-o', '/tmp/kf.ttf'], check=True); src = '/tmp/kf.ttf'
    subprocess.run([sys.executable, '-m', 'fontTools.subset', src, '--unicodes=U+20-7E,U+A0,U+AB,U+BB,U+B7,U+D7,U+401,U+410-44F,U+451,U+2013,U+2014,U+2026', '--flavor=woff2', '--layout-features=kern,lnum,tnum,liga', f'--output-file={out}f-{k}.woff2'], check=True); print(k, os.path.getsize(f'{out}f-{k}.woff2') // 1024, 'КБ')
