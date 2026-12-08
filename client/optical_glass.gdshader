shader_type canvas_item;
// Native reference implementation of Resonance player glass; see provenance receipt.
uniform vec4 accent : source_color = vec4(0.47, 0.78, 0.81, 1.0);
uniform bool reduced_motion = false;
void fragment() {
	float clock = reduced_motion ? 0.0 : TIME;
	float diagonal = pow(abs(UV.x - UV.y), 1.5);
	float scan = step(0.6, fract(FRAGCOORD.y / 5.0));
	float band = pow(max(0.0, 1.0 - abs(UV.y - fract(clock / 4.3)) * 12.0), 2.0);
	float grain = fract(sin(dot(floor(FRAGCOORD.xy), vec2(12.9898, 78.233))) * 43758.5453);
	vec3 glass = mix(vec3(0.02, 0.04, 0.07), accent.rgb, .12 + diagonal * .14);
	COLOR = vec4(glass + accent.rgb * (scan * .045 + band * .09 + grain * .025), .88);
}
