const fs = require('node:fs');
const zlib = require('node:zlib');
const original = fs.readFileSync('archive/index.html', 'utf8');
const tag = /<script type="__bundler\/manifest">([\s\S]*?)<\/script>/;
const manifest = JSON.parse(original.match(tag)[1]);
function edit(id, transform) {
  const entry = manifest[id];
  const bytes = Buffer.from(entry.data, 'base64');
  const source = (entry.compressed ? zlib.gunzipSync(bytes) : bytes).toString();
  manifest[id] = { mime: entry.mime, compressed: false, data: Buffer.from(transform(source)).toString('base64') };
}
// The paper provides the 90% white layer; keep About transparent so it
// doesn't cover the cursor trail with an additional opaque background.
edit('2ad37507-1b03-4a31-aa8c-8f3d0883a2f3', source => source.replace('background: "#FFFFFF"', 'background: "transparent"'));
edit('379d533c-08ae-4923-8422-58bad4c1501e', source => source.replace(/function App\(\) \{[\s\S]*?\/\/ ── pose layouts/, `function App() {
  const vibe = applyVibe("studio");
  return (
    <div style={{ ...appStyles.page, background: vibe.pageBg }}>
      <PixelBackground />
      <main style={appStyles.canvas}>
        <div style={{ ...appStyles.paper, background: "rgba(255,255,255,0.9)", border: "1px solid " + vibe.paperBorder, boxShadow: vibe.paperShadow, zIndex: 1 }}>
          <About density={120} vibe={vibe} />
        </div>
      </main>
    </div>
  );
}

// ── pose layouts`));
edit('e1e30aad-a402-4505-9188-cb6fcf8f293c', source => source.replace(/function Sidebar\([\s\S]*?\/\* ------ icons \(outline\) ------ \*\//, `function Sidebar() {
  return (
    <aside style={sidebarStyles.rail} aria-label="Primary">
      <nav style={sidebarStyles.navGroup}>
        <PixelIconButton isActive={true} aria-label="About" title="About">
          <UserIconFilled />
        </PixelIconButton>
      </nav>
    </aside>
  );
}

/* ------ icons (outline) ------ */`));
edit('379d533c-08ae-4923-8422-58bad4c1501e', source => {
  const start = source.indexOf('function PixelBackground()');
  const end = source.indexOf('function App()', start);
  if (start < 0 || end < 0) throw new Error('Missing cursor trail component');
  return source.slice(0, start) + fs.readFileSync('pixel-background.js', 'utf8') + '\n\n' + source.slice(end);
});
edit('379d533c-08ae-4923-8422-58bad4c1501e', source => source.replace('padding: "16px 16px 16px 92px"', 'padding: "16px"'));
const output = original
  .replace(tag, () => '<script type="__bundler/manifest">' + JSON.stringify(manifest) + '</script>')
  .replace(/<div id="__bundler_thumbnail">[\s\S]*?<\/div>/, '<div id="__bundler_thumbnail" aria-hidden="true"></div>')
  .replace('<div id="__bundler_loading">Unpacking...</div>', '<div id="__bundler_loading" hidden></div>')
  .replace('    * { margin:', '    html { background: #FDFCFC; }\n    * { margin:');
fs.writeFileSync('index.html', require('./build-about.cjs')(output));
