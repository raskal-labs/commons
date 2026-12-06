// Godot 4.7.2 non-threaded export. Match exact seams so template changes fail the build.
import { readFileSync, writeFileSync } from 'node:fs';

const path = process.argv[2];
let loader = readFileSync(path, 'utf8');

function replace(before, after) {
  if (loader.split(before).length !== 2) throw new Error('Godot Web loader changed. Review the startup patch.');
  loader = loader.replace(before, after);
}

replace('getModuleConfig = function (loadPath, response)', 'getModuleConfig = function (loadPath, response, onFailure)');
replace(`if (typeof (WebAssembly.instantiateStreaming) !== 'undefined') {
					WebAssembly.instantiateStreaming(Promise.resolve(r), imports).then(done);
				} else {
					r.arrayBuffer().then(function (buffer) {
						WebAssembly.instantiate(buffer, imports).then(done);
					});
				}`, `const buffered = response => response.arrayBuffer().then(buffer => WebAssembly.instantiate(buffer, imports));
				const bytes = r;
				const instance = typeof WebAssembly.instantiateStreaming === 'function'
					? WebAssembly.instantiateStreaming(bytes.clone(), imports).catch(() => buffered(bytes))
					: buffered(bytes);
				instance.then(done).catch(onFailure);`);
replace(`Godot(me.config.getModuleConfig(loadPath, cloned)).then(function (module) {
								const paths = me.config.persistentPaths;
								module['initFS'](paths).then(function (err) {
									me.rtenv = module;
									if (me.config.unloadAfterInit) {
										Engine.unload();
									}
									resolve();
								});
							});
						});`, `return Godot(me.config.getModuleConfig(loadPath, cloned, reject)).then(function (module) {
								return module['initFS'](me.config.persistentPaths).then(function () {
									me.rtenv = module;
									if (me.config.unloadAfterInit) Engine.unload();
									resolve();
								});
							});
						}).catch(reject);`);
writeFileSync(path, loader);
