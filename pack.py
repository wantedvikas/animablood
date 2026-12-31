"""Puts the engine inside the player, and the player inside the studio, so each is one file."""
import base64, gzip, pathlib
read = lambda p: pathlib.Path(p).read_text()
player = read('player/animablood.js').replace('__WASM__', base64.b64encode(pathlib.Path('out/animablood.wasm').read_bytes()).decode())
pathlib.Path('docs/animablood.js').write_text(player)
print('player', len(gzip.compress(player.encode())), 'bytes gzipped')
if pathlib.Path('studio/index.html').exists():
    page = read('studio/index.html')
    # The page offers the player for download, so it goes in once as text and runs from there.
    parts = {'STYLE': read('studio/style.css') + read('studio/more.css'), 'PLAYER': player, 'SAMPLES': read('studio/samples.js'), 'STUDIO': read('studio/studio.js'),
        # GIFs are made by the engine from github.com/wantedvikas/gifblood.
        'GIFWORKER': read('studio/gif-worker.js'), 'GIFWASM': base64.b64encode(pathlib.Path('studio/gif.wasm').read_bytes()).decode()}
    for name, text in parts.items():
        assert '</script' not in text and page.count(f'/*{name}*/') == 1, name
        page = page.replace(f'/*{name}*/', text)
    pathlib.Path('docs/index.html').write_text(page)
    print('studio', len(page), 'bytes')
