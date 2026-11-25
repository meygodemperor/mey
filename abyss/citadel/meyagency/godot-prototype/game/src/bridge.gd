# bridge.gd — the JS boundary for Ember Forge.
#
# CONTRACT (mirrored in the app's src/lib/game-bridge.ts — keep in sync):
# Every message crosses as a JSON STRING. The app registers
# `window.__meyGame = { emit(kind, payloadJson) }` BEFORE engine start.
# The game registers `window.__meyGameReceive(kind, payloadJson)` at boot.
#
# Game -> app events:
#   ready {} | score {score,combo,total} | wave_cleared {wave}
#   game_over {score,wave,total} | error {message}
# Commands (app -> game), dispatched via `handle_command` on the owner:
#   hello {playerName} | set_difficulty {level 1..5} | send_wave {}
#   set_tint {hex} | pause {paused} | reset {}
class_name MeyGameBridge
extends RefCounted

var _recv_callback: JavaScriptObject = null


func attach(owner: Node) -> void:
	if not OS.has_feature("web"):
		return
	_recv_callback = JavaScriptBridge.create_callback(owner._on_js_command)
	var window := JavaScriptBridge.get_interface("window")
	if window != null:
		window.__meyGameReceive = _recv_callback


func emit(kind: String, payload: Dictionary) -> void:
	if not OS.has_feature("web"):
		return
	var window := JavaScriptBridge.get_interface("window")
	if window == null:
		return
	var emitter = window.__meyGame
	if emitter == null:
		return # App hasn't registered (or tore down) — drop silently.
	emitter.emit(kind, JSON.stringify(payload))


func parse_payload(payload_json: String) -> Dictionary:
	if payload_json == null or payload_json.is_empty():
		return {}
	var parsed = JSON.parse_string(payload_json)
	if parsed is Dictionary:
		return parsed
	return {}
