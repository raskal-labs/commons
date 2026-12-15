// Pixel coordinates use the optical plane's upper-left origin.
uniform vec4 lens_rect = vec4(0.0, 0.0, 100000.0, 100000.0);
bool outside_lens(vec2 pixel) {
 vec2 q = (pixel - lens_rect.xy) / max(lens_rect.zw, vec2(1.0));
 return q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0
  || q.x / 0.08 + q.y / 0.16 < 1.0
  || (1.0-q.x) / 0.1 + q.y / 0.13 < 1.0
  || q.y > 0.78 + q.x * (0.16/0.035)
  || q.y > 0.94 + (q.x-0.035) * (0.06/0.965);
}
