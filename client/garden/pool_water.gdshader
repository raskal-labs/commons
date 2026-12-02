shader_type spatial;

uniform sampler2D pool_reflection : filter_linear, repeat_disable, hint_default_black;
varying vec2 pool_position;

void vertex() {
	pool_position = VERTEX.xz;
}

void fragment() {
	float radius = distance(pool_position, vec2(0.0, -2.09));
	float ripple = cos(radius * 28.0 - TIME * 2.4) * exp(-radius * 1.9);
	vec3 water_normal = normalize(vec3(
		0.028 * sin(pool_position.x * 8.3 + pool_position.y * 5.0 + TIME * 0.7),
		1.0,
		0.035 * ripple + 0.017 * cos(pool_position.y * 10.0 - TIME * 0.9)
	));
	NORMAL = normalize((VIEW_MATRIX * vec4(water_normal, 0.0)).xyz);
	vec2 reflection_uv = vec2(1.0 - SCREEN_UV.x, SCREEN_UV.y);
	reflection_uv += vec2(water_normal.x, water_normal.z) * 0.13;
	vec3 mirror = texture(pool_reflection, reflection_uv).rgb;
	ALBEDO = vec3(0.008, 0.027, 0.025);
	EMISSION = mirror * 0.62 + vec3(0.009, 0.025, 0.027);
	METALLIC = 0.24;
	ROUGHNESS = 0.16;
	SPECULAR = 0.36;
}
