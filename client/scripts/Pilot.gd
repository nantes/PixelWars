# client/scripts/Pilot.gd
extends Node2D

@export var state: Resource # BuildState
@export var target_path: NodePath
var target: Node2D

var fire_timer := 0.0
var dash_cooldown := 0.0

func _ready():
	target = get_node_or_null(target_path)

func _physics_process(delta):
	if target == null:
		return
	var dir = (target.global_position - global_position).normalized()
	# Simple auto-aim
	rotation = lerp_angle(rotation, dir.angle(), 0.1)
	# Move forward with basic speed
	position += Vector2(cos(rotation), sin(rotation)) * 100.0 * state.speed * delta
	# Fire
	fire_timer -= delta
	if fire_timer <= 0.0:
		_fire_weapons()
		fire_timer = max(0.1, 0.6 / max(0.1, state.rof))
	# Dash
	if 'Dash' in state.mobility and dash_cooldown <= 0.0:
		position += Vector2(cos(rotation), sin(rotation)) * 60.0
		dash_cooldown = state.cooldowns.get('Dash', 3.0)
	dash_cooldown = max(0.0, dash_cooldown - delta)

func _fire_weapons():
	# Stub: emit signals or spawn projectiles based on state.weapons and state.spread
	pass
