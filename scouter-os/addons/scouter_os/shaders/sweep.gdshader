shader_type spatial;
#include "lens_mask.gdshaderinc"
render_mode unshaded, blend_add, depth_draw_never, cull_back, shadows_disabled;
uniform float progress = 0.0;
uniform float low = -1.0;
uniform float high = 1.0;
uniform bool reduced_motion = false;
uniform vec4 ink : source_color = vec4(1.0,0.84,0.16,1.0);
varying float height;
void vertex() {
 height = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y;
 VERTEX += NORMAL * 0.002;
}
void fragment() {
 if (outside_lens(vec2(FRAGCOORD.x, VIEWPORT_SIZE.y - FRAGCOORD.y))) { discard; }
 float y = mix(low, high, progress);
 float band = 1.0 - smoothstep(0.01, 0.15, abs(height - y));
 if (reduced_motion) { band = 0.22; }
 if (band < 0.01) { discard; }
 ALBEDO = ink.rgb;
 EMISSION = ink.rgb;
 ALPHA = band * 0.65;
}
