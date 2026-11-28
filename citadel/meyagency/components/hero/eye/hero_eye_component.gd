@tool
class_name HeroEyeComponent
extends Node2D

@export var element: Enums.ELEMENT = Enums.ELEMENT.FIRE:
	set(value):
		element = value
		_apply()

@onready var element_sprite: Sprite2D = $Element



const TEXTURES := {
	Enums.ELEMENT.SUN: preload("res://assets/heroes/sun.svg"),
	Enums.ELEMENT.LIGHTNING: preload("res://assets/heroes/lightning.svg"),
	Enums.ELEMENT.WATER: preload("res://assets/heroes/water.svg"),
	Enums.ELEMENT.EARTH: preload("res://assets/heroes/earth.svg"),
	Enums.ELEMENT.FIRE: preload("res://assets/heroes/fire.svg"),
	Enums.ELEMENT.AIR: preload("res://assets/heroes/air.svg"),
	Enums.ELEMENT.SKY: preload("res://assets/heroes/sky.svg"),
	Enums.ELEMENT.ABYSS: preload("res://assets/heroes/abyss.svg"),
	Enums.ELEMENT.SHADOW: preload("res://assets/heroes/shadow.svg"),
	Enums.ELEMENT.CROSS: preload("res://assets/heroes/cross.svg"),
	Enums.ELEMENT.TREE: preload("res://assets/heroes/tree.svg"),
	Enums.ELEMENT.WHEEL: preload("res://assets/heroes/wheel.svg"),
}

func setup(element: Enums.ELEMENT):
	self.element = element
	
func _apply():
	if not is_node_ready():
		return
	element_sprite.texture = TEXTURES[element]

func _ready() -> void:
	_apply()
