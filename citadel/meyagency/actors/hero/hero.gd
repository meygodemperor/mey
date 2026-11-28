class_name Hero
extends Node2D

@export var data: HeroData

@onready var hero_eye_component: HeroEyeComponent = $HeroEyeComponent

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	hero_eye_component.setup(data.element)

# Called every frame. 'delta' is the elapsed time since the previous frame.
func _process(delta: float) -> void:
	pass
