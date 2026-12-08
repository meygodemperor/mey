class_name HeroMovementComponent
extends Node

@onready var hero: Hero = $".."

# Called when the node enters the scene tree for the first time.
func _ready() -> void:
	pass # Replace with function body.


# Called every frame. 'delta' is the elapsed time since the previous frame.
func _physics_process(delta: float) -> void:
	var x = Input.get_axis("move_left", "move_right")
	var y = Input.get_axis("move_up", "move_down")
	
	var motion = Vector2(x, y).normalized() * hero.stats.movement_speed * delta
	if motion.length() > 0:
		hero.body.move_and_collide(motion)
		hero.body.animation_player.play("moving")
	else:
		hero.body.animation_player.play("RESET")
