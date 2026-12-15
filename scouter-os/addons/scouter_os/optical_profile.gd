extends RefCounted
## One optical-plane rectangle shared by glass, yellow UI and geometry shaders.
static func rect(view_size: Vector2) -> Rect2:
	var height := view_size.y * (0.48 if view_size.y > view_size.x else 0.8)
	return Rect2(Vector2(view_size.x*.045,(view_size.y-height)*.5),Vector2(view_size.x*.91,height))
static func uniform_rect(view_size: Vector2) -> Vector4:
	var value := rect(view_size)
	return Vector4(value.position.x,value.position.y,value.size.x,value.size.y)
