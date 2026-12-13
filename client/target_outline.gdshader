shader_type spatial;
render_mode unshaded, cull_front, depth_draw_never, shadows_disabled;
uniform vec4 ink : source_color = vec4(1.0, 0.84, 0.16, 1.0);
uniform float width = 0.018;
void vertex() {
	// Expand the real surface, compensating for its authored scale. Depth testing stays on.
	vec3 scale = vec3(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz), length(MODEL_MATRIX[2].xyz));
	VERTEX += NORMAL * width / max(scale, vec3(0.00001));
}
void fragment() { ALBEDO = ink.rgb; EMISSION = ink.rgb * 0.5; }
