shader_type canvas_item;
#include "lens_mask.gdshaderinc"
uniform bool enabled = false;
uniform bool reduced_motion = false;

// Only existing yellow-alpha marks are modulated. No screen texture, full-field
// overlay, glass sampling or colour replacement; neutral backing stays identical.
void fragment() {
	vec4 source = COLOR;
	bool yellow = source.r > 0.65 && source.g > 0.5 && source.b < source.g * 0.85;
	if (yellow && outside_lens(FRAGCOORD.xy)) { discard; }
	if (enabled && yellow && source.a > 0.0) {
		float clock = reduced_motion ? 0.0 : TIME;
		vec2 pixel = floor(FRAGCOORD.xy);
		float raster = mix(0.78, 1.0, step(1.0, mod(pixel.y, 3.0)));
		float matrix = mix(0.88, 1.0, step(1.0, mod(pixel.x, 3.0)));
		float noise = fract(sin(dot(pixel + floor(clock * 7.0), vec2(12.9898, 78.233))) * 43758.5453);
		float sweep = 1.0 - 0.16 * step(0.93, fract(pixel.y / 180.0 - clock * 0.24));
		COLOR.a = source.a * raster * matrix * mix(0.94, 1.0, noise) * sweep;
	}
}
