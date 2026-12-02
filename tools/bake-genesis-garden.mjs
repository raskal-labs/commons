import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const [sourceArgument, outputArgument, browserPath] = process.argv.slice(2);
if (!sourceArgument || !outputArgument) {
  throw new Error('Usage: node tools/bake-genesis-garden.mjs <package/commons> <asset directory> [Chromium executable]');
}

const source = resolve(sourceArgument);
const output = resolve(outputArgument);
const require = createRequire(resolve(source, 'package.json'));
const { build } = require('esbuild');
const { chromium } = require('playwright-core');
const publicRoot = resolve(source, 'public');
const gardenRoot = resolve(publicRoot, 'garden');
const assetRoot = resolve(publicRoot, 'assets/genesis');
const room = await readFile(resolve(gardenRoot, 'room.js'), 'utf8');
const ring = '  plantStoneRing(scene,stones.scene,measured,ivy,flowers,distant,compact);';
const ready = "  controls();applyView('plan');resize();connect();";
if (!room.includes(ring) || !room.includes(ready)) {
  throw new Error('Garden initialization differs from the documented source revision');
}

const bake = `
  for (const bed of ring.children.filter(child => child.isLOD)) {
    bed.autoUpdate = false;
    bed.levels.forEach(({ object }, index) => { object.visible = index === 0; });
  }
  window.gardenBake = async (layer) => {
    const layers = { court: [model], ivy: [ivyGroup], moss: [moss.scene] };
    const partsPerFile = Math.ceil(ring.children.length / 4);
    for (let index = 0; index < 4; index++) {
      layers['planting-' + index] = ring.children.slice(index * partsPerFile, (index + 1) * partsPerFile);
    }
    // Each export is a separate layer. Passing a clone avoids detaching the reference.
    const group = new T.Scene();
    for (const part of layers[layer]) group.add(part.clone(true));
    const batches = {};
    const instances = [];
    const visible = new Set();
    group.traverseVisible(part => visible.add(part));
    group.traverse(part => { if (part.isInstancedMesh) instances.push(part); });
    for (const [index, original] of instances.entries()) {
      // Godot's glTF importer does not read EXT_mesh_gpu_instancing.
      // Export one ordinary mesh template and restore the transforms as a MultiMesh.
      const name = 'GardenBatch_' + layer.replaceAll('-', '_') + '_' + index;
      const template = new T.Mesh(original.geometry, original.material);
      template.name = name;
      template.position.copy(original.position);
      template.quaternion.copy(original.quaternion);
      template.scale.copy(original.scale);
      original.parent.add(template);
      original.removeFromParent();
      const matrix = new T.Matrix4();
      if (!visible.has(original)) continue;
      batches[name] = Array.from({ length: original.count }, (_, instance) => {
        original.getMatrixAt(instance, matrix);
        return matrix.toArray();
      });
    }
    group.updateMatrixWorld(true);
    const bytes = await new GLTFExporter().parseAsync(group, {
      binary: true, onlyVisible: true, maxTextureSize: 1024
    });
    for (const [extension, body] of [['.glb', bytes], ['.json', JSON.stringify(batches)]]) {
      const response = await fetch('/bake/' + layer + extension, { method: 'PUT', body });
      if (!response.ok) throw new Error('Writing ' + layer + extension + ' failed');
    }
  };
  return;
`;
const esbuild = await build({
  stdin: {
    resolveDir: gardenRoot,
    loader: 'js',
    contents: "import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';\n" +
      room.replace(ring, ring + "\n  const ring = scene.getObjectByName('Flowering stone ring');")
        .replace(ready, bake)
  },
  bundle: true,
  write: false,
});

const contentTypes = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp' };
const layers = ['court', 'ivy', 'moss', 'planting-0', 'planting-1', 'planting-2', 'planting-3'];
const batches = {};
await mkdir(output, { recursive: true });
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    const baked = layers.flatMap(name => [name + '.glb', name + '.json'])
      .find(name => path === '/bake/' + name);
    if (req.method === 'PUT' && baked) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const data = Buffer.concat(chunks);
      if (baked.endsWith('.json')) Object.assign(batches, JSON.parse(data));
      else await writeFile(resolve(output, baked), data);
      res.writeHead(201).end();
    } else if (path === '/garden/app.js' || path === '/socket.io/socket.io.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript' })
        .end(path === '/garden/app.js' ? esbuild.outputFiles[0].contents : '');
    } else if (path === '/api/rooms/genesis/objects') {
      const { objects } = JSON.parse(await readFile(resolve(assetRoot, 'layout.json'), 'utf8'));
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ objects }));
    } else {
      const file = resolve(publicRoot, '.' + (path === '/garden/' ? '/garden/index.html' : path));
      if (!file.startsWith(publicRoot + sep)) {
        res.writeHead(404).end();
        return;
      }
      const bytes = await readFile(file);
      res.writeHead(200, { 'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream' }).end(bytes);
    }
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise(ready => server.listen(0, '127.0.0.1', ready));
let browser;
try {
  browser = await chromium.launch({ executablePath: browserPath, args: ['--enable-unsafe-swiftshader'] });
  // The compact profile reuses the authored layout and supplies the mobile-detail foliage.
  const page = await browser.newPage({ viewport: { width: 700, height: 850 } });
  page.on('pageerror', error => console.error(error.message));
  page.on('console', message => {
    if (message.type() === 'error') console.error(message.text());
  });
  await page.goto('http://127.0.0.1:' + server.address().port + '/garden/');
  await page.waitForFunction(() => typeof window.gardenBake === 'function');
  for (const layer of layers) {
    await page.evaluate(name => window.gardenBake(name), layer);
    console.log('Baked ' + layer);
  }
  await writeFile(resolve(output, 'instances.json'), JSON.stringify(batches) + '\n');
  for (const name of ['stonehenge.glb', 'evening.webp', 'layout.json', 'henge-layout.json']) {
    await writeFile(resolve(output, name), await readFile(resolve(assetRoot, name)));
  }
} finally {
  await browser?.close();
  server.close();
}
