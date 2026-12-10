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
	float facing = clamp(dot(normalize(NORMAL), normalize(VIEW)), 0.0, 1.0);
	float fresnel = pow(1.0 - facing, 2.4);
	vec2 mirror_uv = vec2(1.0 - SCREEN_UV.x, SCREEN_UV.y);
	mirror_uv += water_normal.xz * 0.13;
	vec3 mirror = texture(pool_reflection, mirror_uv).rgb;
	ALBEDO = vec3(0.009, 0.036, 0.036);
	EMISSION = mirror * vec3(0.44, 0.64, 0.68) * mix(0.17, 0.78, fresnel);
	EMISSION += vec3(0.004, 0.018, 0.021);

	for (int i = 0; i < 6; i++) {
		float angle = float(i) * 1.04719755 + 0.32;
		vec2 lamp = vec2(cos(angle), sin(angle)) * 2.02;
		float distance_to_lamp = distance(pool_position, lamp);
		EMISSION += vec3(0.12, 0.36, 0.34) * exp(-distance_to_lamp * 6.8);
	}

	METALLIC = 0.14;
	ROUGHNESS = 0.16;
	SPECULAR = 0.36;
	ALPHA = mix(0.29, 0.87, fresnel);
}
