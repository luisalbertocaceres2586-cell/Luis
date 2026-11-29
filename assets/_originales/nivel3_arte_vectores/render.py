import sys, importlib.util
from playwright.sync_api import sync_playwright
def render(items, outdir, size=(400,480)):
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(viewport={'width':size[0],'height':size[1]})
        for name,svg in items.items():
            pg.set_content(f'<html><body style="margin:0;background:transparent">{svg}</body></html>')
            pg.screenshot(path=f'{outdir}/{name}.png',omit_background=True,clip={'x':0,'y':0,'width':size[0],'height':size[1]})
        b.close()
if __name__=='__main__':
    spec=importlib.util.spec_from_file_location('g',sys.argv[1]); m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    render({k:f() for k,f in m.GU.items()}, sys.argv[2])
