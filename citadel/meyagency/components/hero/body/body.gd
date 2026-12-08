@tool
class_name HeroBodyComponent
extends CharacterBody2D

@export var size: float = 0.25
@onready var shape: Sprite2D = $Shape
@onready var eye: Sprite2D = $Eye
@onready var pupil: Sprite2D = $Pupil
@onready var animation_player: AnimationPlayer = $AnimationPlayer

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	var scale = Vector2(size, size)
	shape.scale = scale
	eye.scale = scale
	pupil.scale = scale

# Called every frame. 'delta' is the elapsed time since the previous frame.
func _process(delta: float) -> void:
	pass
