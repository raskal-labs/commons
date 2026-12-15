shader_type spatial;
render_mode unshaded, cull_back;
uniform vec4 ink : source_color = vec4(1.0,0.84,0.16,1.0);
uniform float progress = 0.0;
uniform float low = -1.0;
uniform float high = 1.0;
varying float height;
void vertex() { height = VERTEX.y; }
void fragment() {
 if (height > mix(low, high, progress)) { discard; }
 ALBEDO = ink.rgb;
 EMISSION = ink.rgb * 0.15;
}
