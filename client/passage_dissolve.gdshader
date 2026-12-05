shader_type spatial;
render_mode unshaded;

uniform vec4 hue : source_color;
uniform float strength = 0.0;
uniform float dissolve = 0.0;
varying vec3 local_point;

void vertex() {
	local_point = VERTEX;
}

void fragment() {
	vec3 cell = floor(local_point * 48.0);
	float grain = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
	if (grain < dissolve) {
		discard;
	}
	ALBEDO = hue.rgb * strength * (0.85 + grain * 0.4);
}
