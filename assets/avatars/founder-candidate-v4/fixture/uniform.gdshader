shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
// TEXCOORD_0 exact constant zone tags: (1,0) cloth, (0,1) trim,
// (0,0) leather, (1,1) metal. COLOR is the authored linear default.
// No textures, screen reads, derivatives, compute or renderer-specific features.
uniform vec4 primary : source_color = vec4(1.0);
uniform vec4 secondary : source_color = vec4(1.0);
uniform vec4 leather : source_color = vec4(1.0);
uniform vec4 metal : source_color = vec4(1.0);
uniform vec4 default_primary : source_color = vec4(1.0);
uniform vec4 default_secondary : source_color = vec4(1.0);
uniform vec4 default_leather : source_color = vec4(1.0);
uniform vec4 default_metal : source_color = vec4(1.0);
void fragment() {
    bool u = UV.x > 0.5;
    bool v = UV.y > 0.5;
    vec3 tint = u ? (v ? metal.rgb : primary.rgb) : (v ? secondary.rgb : leather.rgb);
    vec3 base = u ? (v ? default_metal.rgb : default_primary.rgb) : (v ? default_secondary.rgb : default_leather.rgb);
    ALBEDO = clamp(COLOR.rgb * tint / max(base, vec3(0.001)), vec3(0.0), vec3(1.0));
    METALLIC = u && v ? 0.68 : 0.0;
    ROUGHNESS = u && v ? 0.34 : 0.82;
}
