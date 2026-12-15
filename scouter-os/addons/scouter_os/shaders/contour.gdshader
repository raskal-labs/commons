shader_type spatial;
#include "lens_mask.gdshaderinc"
render_mode unshaded, cull_front, depth_draw_never, shadows_disabled;
uniform vec4 ink : source_color = vec4(1.0, 0.84, 0.16, 1.0);
uniform float width = 0.018;
uniform vec2 screen_center = vec2(0.0);
uniform bool reduced_motion = false;
uniform bool effects_enabled = true;
void vertex() {
	vec4 clip = PROJECTION_MATRIX * MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	vec2 pixel = (clip.xy / clip.w * 0.5 + 0.5) * VIEWPORT_SIZE;
	float angle = atan(pixel.y - screen_center.y, pixel.x - screen_center.x) / 6.2831853;
	float contour_phase = fract(angle - TIME * 0.12);
	float tail = fract(contour_phase - 0.935);
	float node = reduced_motion || !effects_enabled ? 0.0 : 1.0 - smoothstep(0.0, 0.014, min(tail, 1.0 - tail));
	// Expand the real surface, compensating for its authored scale. Depth testing stays on.
	vec3 scale = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz));
	VERTEX += NORMAL * width * (1.0 + node * 0.9) / max(scale, vec3(0.00001));
}
void fragment() {
 if (outside_lens(vec2(FRAGCOORD.x, VIEWPORT_SIZE.y - FRAGCOORD.y))) { discard; }
	// Polar phase follows the projected real contour, never a bounding rectangle.
	float angle = atan(FRAGCOORD.y - screen_center.y, FRAGCOORD.x - screen_center.x) / 6.2831853;
	float phase = fract(angle - TIME * 0.12);
	if (!reduced_motion && effects_enabled && phase > 0.96) { discard; }
	float taper = reduced_motion || !effects_enabled || phase < 0.78 ? 1.0 : mix(0.45, 1.0, smoothstep(0.78, 0.935, phase));
	float node = reduced_motion || !effects_enabled ? 0.0 : 1.0 - smoothstep(0.0, 0.014, abs(phase - 0.935));
	float raster = effects_enabled ? mix(0.83, 1.0, step(1.0, mod(floor(FRAGCOORD.y), 3.0))) : 1.0;
	ALBEDO = ink.rgb;
	EMISSION = ink.rgb * (0.5 + node * 0.8);
	ALPHA = ink.a * mix(taper * raster, 1.0, node);
}
