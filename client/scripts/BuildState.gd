# client/scripts/BuildState.gd
extends Resource
class_name BuildState

@export var name: String = "Balanced"
@export var hp: float = 100.0
@export var speed: float = 1.0
@export var turn_rate: float = 0.9
@export var rof: float = 1.0
@export var damage: float = 1.0
@export var spread: float = 0.0
@export var cooldowns := {}

var weapons := []
var defense := []
var mobility := []
var sensors := []

func has(cat: String, k: String) -> bool:
	if cat == "weapons": return k in weapons
	if cat == "defense": return k in defense
	if cat == "mobility": return k in mobility
	if cat == "sensors": return k in sensors
	return false
