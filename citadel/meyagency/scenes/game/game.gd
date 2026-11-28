class_name Game
extends Node

@onready var nav: Nav = $VBoxContainer/Nav

func _ready() -> void:
	nav.setup()
