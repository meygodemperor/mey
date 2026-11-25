"""Webcam shutter watcher.

Two signals, fused:

* the camera device disappearing (some privacy switches cut USB power), and
* the brightness of a 32x32 grey frame.

While the webcam service is publishing, the frame comes from the Pi's RTSP
relay (`/cam`), so no second process fights ffmpeg for the device. While the
service is stopped, the watcher probes the device directly. A closed shutter
is near-black; `threshold` is mean luma, with a 10-level hysteresis band.
"""
from __future__ import annotations

import os
import statistics
import subprocess
import threading
import time
from dataclasses import dataclass
from typing import Callable

OPEN = "open"
CLOSED = "closed"
UNKNOWN = "unknown"

HYSTERESIS = 10.0
FRAME_BYTES = 32 * 32


@dataclass
class Sample:
    mean: float
    stddev: float
    source: str
    ts: float


class ShutterWatcher:
    def __init__(
        self,
        device: str,
        rtsp_url: str,
        threshold: float,
        probe_interval: float,
        sample_interval: float,
        on_change: Callable[[str, bool], None],
    ) -> None:
        self.device = device
        self.rtsp_url = rtsp_url
        self.threshold = float(threshold)
        self.probe_interval = float(probe_interval)
        self.sample_interval = float(sample_interval)
        self.on_change = on_change
        self.publisher_running = False
        self.state = UNKNOWN
        self.last_sample: Sample | None = None
        self.last_error = ""
        self._initial = True
        self._dark = 0
        self._bright = 0
        self._stop = threading.Event()
        self._wake = threading.Event()
        self._lock = threading.Lock()
        self.thread = threading.Thread(target=self._loop, name="shutter", daemon=True)

    # ---- controls -----------------------------------------------------
    def start(self) -> None:
        self.thread.start()

    def stop(self) -> None:
        self._stop.set()
        self._wake.set()

    def poke(self) -> None:
        self._wake.set()

    def set_publisher_running(self, running: bool) -> None:
        if running != self.publisher_running:
            self.publisher_running = running
            self._wake.set()

    def set_threshold(self, value: float) -> None:
        with self._lock:
            self.threshold = float(value)
        self._wake.set()

    def set_rtsp(self, url: str) -> None:
        self.rtsp_url = url
        self._wake.set()

    # ---- sampling -----------------------------------------------------
    def _grab(self, command: list[str]) -> bytes | None:
        try:
            result = subprocess.run(
                command,
                capture_output=True,
                timeout=8,
                check=False,
            )
        except (subprocess.TimeoutExpired, OSError):
            return None
        if result.returncode != 0 or len(result.stdout) != FRAME_BYTES:
            if result.stderr:
                self.last_error = result.stderr.decode("utf-8", "replace").strip().splitlines()[-1][:160]
            return None
        return result.stdout

    def _sample_rtsp(self) -> Sample | None:
        if not self.rtsp_url:
            return None
        frame = self._grab(
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-rtsp_transport", "tcp",
                "-i", self.rtsp_url, "-frames:v", "1", "-vf", "scale=32:32,format=gray",
                "-f", "rawvideo", "-",
            ]
        )
        if frame is None:
            return None
        return self._measure(frame, "rtsp")

    def _sample_device(self) -> Sample | None:
        frame = self._grab(
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
                "-f", "v4l2", "-input_format", "mjpeg", "-video_size", "320x240",
                "-framerate", "5", "-i", self.device, "-frames:v", "1",
                "-vf", "scale=32:32,format=gray", "-f", "rawvideo", "-",
            ]
        )
        if frame is None:
            return None
        return self._measure(frame, "device")

    def _measure(self, frame: bytes, source: str) -> Sample:
        values = list(frame)
        return Sample(
            mean=round(sum(values) / len(values), 1),
            stddev=round(statistics.pstdev(values), 1),
            source=source,
            ts=time.time(),
        )

    # ---- classification ----------------------------------------------
    def _emit(self, state: str) -> None:
        if state == self.state:
            return
        self.state = state
        initial = self._initial
        self._initial = False
        self.on_change(state, initial)

    def _classify(self, sample: Sample) -> None:
        with self._lock:
            threshold = self.threshold
        mean = sample.mean
        if mean <= threshold:
            self._dark += 1
            self._bright = 0
            if self._dark >= 2:
                self._emit(CLOSED)
        elif mean >= threshold + HYSTERESIS:
            self._bright += 1
            self._dark = 0
            if self._bright >= 2:
                self._emit(OPEN)
        else:
            self._dark = 0
            self._bright = 0

    # ---- loop ---------------------------------------------------------
    def _loop(self) -> None:
        while not self._stop.is_set():
            started = time.monotonic()
            present = os.path.exists(self.device)

            if not present:
                self.last_sample = None
                self.last_error = ""
                self._emit(CLOSED)
            else:
                sample = None
                if self.publisher_running:
                    sample = self._sample_rtsp()
                else:
                    sample = self._sample_device()
                if sample is not None:
                    self.last_sample = sample
                    self.last_error = ""
                    self._classify(sample)

            interval = self.sample_interval if self.publisher_running else self.probe_interval
            elapsed = time.monotonic() - started
            self._wake.wait(max(0.25, interval - elapsed))
            self._wake.clear()

    def snapshot(self) -> dict:
        sample = self.last_sample
        return {
            "state": self.state,
            "publisher_running": self.publisher_running,
            "mean": sample.mean if sample else None,
            "stddev": sample.stddev if sample else None,
            "source": sample.source if sample else "",
            "age": round(time.time() - sample.ts, 1) if sample else None,
            "error": self.last_error,
        }
