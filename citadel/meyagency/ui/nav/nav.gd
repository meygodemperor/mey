class_name Nav
extends Control

signal navigate(element: Enums.ELEMENT)

@export var current: Enums.ELEMENT = Enums.ELEMENT.FIRE

var buttons: Array[EyeButton]:
	get:
		return $HBoxContainer.get_children() as Array[EyeButton]

const PAGES: Dictionary[Enums.ELEMENT, PackedScene] = {
	Enums.ELEMENT.SUN: preload("res://scenes/heroes/Heroes.tscn"),
	Enums.ELEMENT.FIRE: preload("res://scenes/map/Map.tscn"),
	Enums.ELEMENT.AIR: preload("res://scenes/citadel/Citadel.tscn"),
}

var pages: Dictionary[Enums.ELEMENT, Control]
@onready var host: Control = $"../Host"

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	for button in buttons:
		button.pressed.connect(switch_page)

func switch_page(element: Enums.ELEMENT):
	var page = get_page(element)
	
	if current in pages:
		toggle_page(get_page(current), false)
		
	current = element
	toggle_page(page, true)
	
	navigate.emit(element)
	
func toggle_page(page: Control, active: bool):
	page.visible = active
	if active:
		page.process_mode = Node.PROCESS_MODE_INHERIT
	else:
		page.process_mode = Node.PROCESS_MODE_DISABLED

func get_page(element: Enums.ELEMENT):
	if element not in pages:
		var page := PAGES[element].instantiate() as Control
		toggle_page(page, false)
		host.add_child(page)
		pages[element] = page
	
	return pages[element]
	
func setup():
	switch_page(current)
