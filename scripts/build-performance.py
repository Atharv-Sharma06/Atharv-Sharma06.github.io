from pathlib import Path
import subprocess,os,shutil
# Rebuild checked-in static assets using esbuild 0.25.12 from PATH or ESBUILD.
# No CDN or runtime bundler. Run from any directory: python scripts/build-performance.py
s=Path(__file__).resolve().parents[1]
es=os.environ.get('ESBUILD') or shutil.which('esbuild')
if not es:raise SystemExit('Set ESBUILD to your esbuild 0.25.12 binary or add it to PATH.')
if subprocess.check_output([es,'--version'],text=True).strip()!='0.25.12':raise SystemExit('Use esbuild 0.25.12 to reproduce these assets.')
def run(args,content=None):
 subprocess.run([str(es),*args],cwd=s,input=content,text=True,check=True)
run(['portfolio.js','--bundle','--minify','--format=esm','--outfile=assets/portfolio-dialogs.js','--legal-comments=none'])
run(['src/portfolio-prologue.js','--bundle','--minify','--format=esm','--external:../assets/portfolio-dialogs.js*','--outfile=assets/portfolio-prologue.js','--legal-comments=none'])
# CSS is concatenated in its original cascade order; rebase the one subdirectory-relative image URL.
sources=['desktop.css','portfolio.css','assets/portfolio-cinema.css','assets/fullscreen-prologue.css','assets/studio.css','assets/vendor/lenis-1.3.31/lenis.css','assets/optical.css','assets/helix.css']
css='\n'.join((s/n).read_text().replace('url("helix-spine.svg")','url("assets/helix-spine.svg")') for n in sources)
css+='\n@media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){.panel-copy>button,.sources>button{transition:scale .25s cubic-bezier(.18,.82,.16,1)}.panel-copy>button:hover,.sources>button:hover{scale:1.02}}'
(s/'portfolio-fast.css').write_bytes(subprocess.check_output([str(es),'--loader=css','--minify'],cwd=s,input=css.encode()))
