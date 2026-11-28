@tool
class_name EyeButton
extends Control

signal pressed(element: Enums.ELEMENT)

@export var element: Enums.ELEMENT = Enums.ELEMENT.FIRE:
		set(value):
			element = value
			if hero_eye_component:
				hero_eye_component.element = value
@onready var hero_eye_component: HeroEyeComponent = $HeroEyeComponent

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	hero_eye_component.setup(element)



func _gui_input(event: InputEvent) -> void:
	var mb := event as InputEventMouseButton
	if mb != null:
		if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
			pressed.emit(element)
			accept_event()
