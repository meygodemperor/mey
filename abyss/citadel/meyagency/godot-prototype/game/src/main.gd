# main.gd — Ember Forge. A fire-voice arcade clicker drawn entirely with
# primitive shapes (no imported assets, so headless export stays trivial).
#
# Loop: embers rise from the forge; click/tap one to hammer it (+points,
# combo while hits land within COMBO_WINDOW_S). Embers that escape off the
# top reset the combo; MAX_ESCAPED escapes ends the run. Every WAVE_SIZE
# hits the wave increments and spawning gets hotter.
extends Node2D

# Logical design size. The REAL visible size comes from the viewport every
# frame (stretch is canvas_items + expand, and the web canvas is Adaptive),
# so wide screens see more world instead of stretched pixels. vw/vh always
# hold the current visible size in canvas coordinates.
const DESIGN_W := 960.0
const DESIGN_H := 540.0
const COMBO_WINDOW_S := 2.5
const WAVE_SIZE := 10
const MAX_ESCAPED := 10
const BG := Color("0d0505")

var vw := DESIGN_W
var vh := DESIGN_H

var _bridge := MeyGameBridge.new()

# --- run state ---------------------------------------------------------------
var score := 0
var combo := 0
var best_combo := 0
var total := 0
var wave := 1
var escaped := 0
var game_over := false
var paused_game := false
var difficulty := 2
var accent := Color("ffe600")
var player_name := ""
var _time := 0.0
var _spawn_in := 0.5
var _since_hit := 99.0
var _embers: Array = []   # {pos: Vector2, speed, sway, phase, radius, hue}
var _bursts: Array = []   # {pos: Vector2, vel: Vector2, life: float, max: float}

var _rng := RandomNumberGenerator.new()

# --- HUD ----------------------------------------------------------------------
var _hud_score: Label
var _hud_wave: Label
var _hud_name: Label
var _hud_hint: Label


func _ready() -> void:
	_rng.randomize()
	_sync_viewport_size()
	_build_hud()
	_bridge.attach(self)
	_bridge.emit("ready", {})


func _sync_viewport_size() -> void:
	var rs := get_viewport_rect().size
	if rs.x > 0.0 and rs.y > 0.0:
		vw = rs.x
		vh = rs.y


func _build_hud() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 10
	add_child(layer)
	_hud_score = _make_label(layer, 20, 14, 34)
	_hud_wave = _make_label(layer, 20, 56, 24)
	_hud_name = _make_label(layer, 20, 92, 20)
	_hud_hint = _make_label(layer, 20, 500, 18)
	_hud_hint.text = "Click the rising embers — don't let 10 escape."
	_hud_hint.position = Vector2(20, vh - 40.0)
	_refresh_hud()


func _make_label(parent: Node, x: float, y: float, size: int) -> Label:
	var label := Label.new()
	label.position = Vector2(x, y)
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", Color("ffe600"))
	label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	label.add_theme_constant_override("shadow_offset_x", 2)
	label.add_theme_constant_override("shadow_offset_y", 2)
	parent.add_child(label)
	return label


func _refresh_hud() -> void:
	_hud_score.text = "SCORE %d   COMBO x%d" % [score, combo]
	_hud_wave.text = "WAVE %d — escaped %d/%d" % [wave, escaped, MAX_ESCAPED]
	_hud_name.text = ("Forged by %s" % player_name) if player_name != "" else "Ember Forge"


# --- simulation ------------------------------------------------------------------
func _process(delta: float) -> void:
	_time += delta
	_sync_viewport_size()
	_hud_hint.position = Vector2(20, vh - 40.0)
	if paused_game:
		queue_redraw()
		return
	_since_hit += delta
	if _since_hit > COMBO_WINDOW_S and combo > 0:
		combo = 0
		_refresh_hud()
	if not game_over:
		_spawn_in -= delta
		if _spawn_in <= 0.0:
			_spawn_ember()
			_spawn_in = _spawn_interval()
	_update_embers(delta)
	_update_bursts(delta)
	queue_redraw()


func _spawn_interval() -> float:
	# Hotter waves + higher difficulty = faster spawns. Angel-ish defaults.
	var base := lerpf(1.4, 0.45, float(difficulty - 1) / 4.0)
	base *= pow(0.93, float(wave - 1))
	return maxf(0.18, base * _rng.randf_range(0.7, 1.2))


func _spawn_ember() -> void:
	# Fall speed scales with visible height, so an ember always takes
	# roughly the same seconds to cross — tall phone viewports stay playable.
	var height_factor := vh / DESIGN_H
	var speed := lerpf(70.0, 170.0, float(difficulty - 1) / 4.0)
	speed *= 1.0 + float(wave - 1) * 0.08
	speed *= height_factor
	_embers.append({
		"pos": Vector2(_rng.randf_range(80.0, vw - 80.0), vh + 20.0),
		"speed": speed * _rng.randf_range(0.85, 1.2),
		"sway": _rng.randf_range(20.0, 60.0),
		"phase": _rng.randf_range(0.0, TAU),
		"radius": _rng.randf_range(14.0, 22.0),
	})
	if _embers.size() > 66:
		_embers.pop_front()


func _update_embers(delta: float) -> void:
	for i in range(_embers.size() - 1, -1, -1):
		var e: Dictionary = _embers[i]
		var p: Vector2 = e["pos"]
		p.y -= float(e["speed"]) * delta
		p.x += sin(_time * 2.2 + float(e["phase"])) * float(e["sway"]) * delta
		p.x = clampf(p.x, 30.0, vw - 30.0)
		e["pos"] = p
		if p.y < -30.0:
			_embers.remove_at(i)
			_on_ember_escaped()


func _update_bursts(delta: float) -> void:
	for i in range(_bursts.size() - 1, -1, -1):
		var b: Dictionary = _bursts[i]
		b["life"] = float(b["life"]) - delta
		if float(b["life"]) <= 0.0:
			_bursts.remove_at(i)
			continue
		b["pos"] = (b["pos"] as Vector2) + (b["vel"] as Vector2) * delta


func _on_ember_escaped() -> void:
	if game_over:
		return
	escaped += 1
	combo = 0
	if escaped >= MAX_ESCAPED:
		game_over = true
		_bridge.emit("game_over", {"score": score, "wave": wave, "total": total})
	_refresh_hud()


func _unhandled_input(event: InputEvent) -> void:
	var pos := Vector2.ZERO
	var tapped := false
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
			pos = mb.position
			tapped = true
	elif event is InputEventScreenTouch:
		var st := event as InputEventScreenTouch
		if st.pressed:
			pos = st.position
			tapped = true
	if not tapped:
		return
	if game_over:
		_reset_run()
		return
	if paused_game:
		return
	# Viewport may be scaled — map the click into canvas coordinates.
	var xform: Transform2D = get_canvas_transform()
	pos = xform.affine_inverse() * pos
	_try_hammer(pos)


func _try_hammer(pos: Vector2) -> void:
	for i in range(_embers.size() - 1, -1, -1):
		var e: Dictionary = _embers[i]
		if pos.distance_to(e["pos"]) <= float(e["radius"]) + 8.0:
			_embers.remove_at(i)
			_hammer_hit(e)
			return


func _hammer_hit(e: Dictionary) -> void:
	total += 1
	if _since_hit <= COMBO_WINDOW_S:
		combo += 1
	else:
		combo = 1
	best_combo = maxi(best_combo, combo)
	_since_hit = 0.0
	score += 10 + combo * 2
	_spawn_burst(e["pos"], float(e["radius"]))
	_bridge.emit("score", {"score": score, "combo": combo, "total": total})
	if total % WAVE_SIZE == 0:
		wave += 1
		_bridge.emit("wave_cleared", {"wave": wave - 1})
	_refresh_hud()


func _spawn_burst(pos: Vector2, radius: float) -> void:
	for k in range(12):
		var a := _rng.randf_range(0.0, TAU)
		var sp := _rng.randf_range(60.0, 220.0)
		_bursts.append({
			"pos": pos,
			"vel": Vector2(cos(a), sin(a)) * sp,
			"life": _rng.randf_range(0.3, 0.7),
			"max": 0.7,
		})
	if _bursts.size() > 222:
		_bursts = _bursts.slice(_bursts.size() - 222)


func _reset_run() -> void:
	score = 0
	combo = 0
	best_combo = 0
	total = 0
	wave = 1
	escaped = 0
	game_over = false
	_since_hit = 99.0
	_embers.clear()
	_bursts.clear()
	_spawn_in = 0.5
	_refresh_hud()


# --- drawing ---------------------------------------------------------------------
func _draw() -> void:
	_sync_viewport_size()
	# Oversized backdrop: whatever the engine reports, the whole canvas reads
	# as game. A stale or mismatched viewport can never show chrome.
	var margin := 2000.0
	draw_rect(Rect2(-margin, -margin, vw + margin * 2.0, vh + margin * 2.0), BG)
	_draw_stars()
	_draw_forge()
	for e in _embers:
		_draw_ember(e)
	for b in _bursts:
		_draw_spark(b)
	if game_over:
		_draw_game_over()
	elif paused_game:
		_draw_center_text("PAUSED")


func _draw_stars() -> void:
	# Deterministic backdrop across the whole visible area.
	var span_x := int(maxf(vw, 1.0))
	var span_y := int(maxf(vh - 160.0, 1.0))
	for i in range(66):
		var hx := float((i * 137) % span_x)
		var hy := float((i * 251) % span_y)
		var tw := 0.25 + 0.25 * sin(_time * 1.5 + float(i))
		draw_circle(Vector2(hx, hy), 1.5, Color(1, 0.9, 0.4, tw * 0.5))


func _draw_forge() -> void:
	var glow := accent
	var cx := vw / 2.0
	var top := vh - 70.0
	# Heat glow above the hearth.
	for i in range(3):
		var r := 260.0 - float(i) * 70.0
		draw_circle(Vector2(cx, vh + 40.0), r, Color(glow, 0.05))
	# Hearth body + rim + fire mouth, always centred no matter the width.
	var hw := minf(500.0, vw - 60.0)
	var hx0 := cx - hw / 2.0
	var flames := 7
	var step := hw / float(flames)
	draw_rect(Rect2(hx0, top, hw, 70), Color("1a0a06"))
	draw_rect(Rect2(hx0, top, hw, 10), Color("3a1408"))
	var flick := 1.0 + 0.06 * sin(_time * 9.0)
	for i in range(flames):
		var fx := hx0 + 24.0 + float(i) * step
		var fh := (44.0 + 10.0 * sin(_time * 7.0 + float(i) * 1.3)) * flick
		draw_rect(Rect2(fx, top - fh, 34, fh), Color("ff6b1a"))
		draw_rect(Rect2(fx + 8, top - fh * 0.55, 18, fh * 0.55), glow)


func _draw_ember(e: Dictionary) -> void:
	var p: Vector2 = e["pos"]
	var r: float = e["radius"]
	var pulse := 1.0 + 0.12 * sin(_time * 6.0 + float(e["phase"]))
	draw_circle(p, r * 1.9 * pulse, Color(accent, 0.12))
	draw_circle(p, r * 1.3 * pulse, Color("ff6b1a", 0.55))
	draw_circle(p, r * 0.7 * pulse, accent)
	draw_circle(p + Vector2(-r * 0.25, -r * 0.25), r * 0.28, Color(1, 1, 1, 0.9))


func _draw_spark(b: Dictionary) -> void:
	var life: float = b["life"]
	var frac: float = clampf(life / 0.7, 0.0, 1.0)
	draw_circle(b["pos"], 3.0 * frac + 1.0, Color(accent, frac))


func _draw_game_over() -> void:
	var margin := 2000.0
	draw_rect(Rect2(-margin, -margin, vw + margin * 2.0, vh + margin * 2.0), Color(0, 0, 0, 0.55))
	_draw_center_text("THE FORGE COOLS — click to forge again")


func _draw_center_text(msg: String) -> void:
	var font := ThemeDB.fallback_font
	var size := 30
	var w := font.get_string_size(msg, HORIZONTAL_ALIGNMENT_CENTER, -1, size).x
	draw_string(font, Vector2((vw - w) / 2.0, vh / 2.0), msg, HORIZONTAL_ALIGNMENT_LEFT, -1, size, Color("ffe600"))


# --- app commands ------------------------------------------------------------------
# Called by the page as window.__meyGameReceive(kind, payloadJson).
func _on_js_command(args: Array) -> void:
	if args.size() < 1:
		return
	var kind := str(args[0])
	var payload := _bridge.parse_payload(str(args[1]) if args.size() > 1 else "")
	match kind:
		"hello":
			player_name = str(payload.get("playerName", ""))
			_refresh_hud()
		"set_difficulty":
			difficulty = clampi(int(payload.get("level", 2)), 1, 5)
		"send_wave":
			for k in range(8):
				_spawn_ember()
		"set_tint":
			var parsed := Color.html(str(payload.get("hex", "#ffe600")))
			accent = parsed
		"pause":
			paused_game = bool(payload.get("paused", false))
		"reset":
			_reset_run()
