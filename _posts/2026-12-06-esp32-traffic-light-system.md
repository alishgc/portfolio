---
layout: post
title: "Wi-Fi Controlled Traffic Light on the ESP32 with a Browser Dashboard"
date: 2026-12-06 14:30:00 +0545
thumbnail: /assets/img/post_img/traffic-light/traffic-light-system-esp32.jpg
excerpt: "How I built a three-LED traffic light on an ESP32 that hosts its own Wi-Fi network and web dashboard, with manual and automatic modes driven by millis() instead of delay()."
---

A small traffic light system around an ESP32. The board creates its own Wi-Fi network and serves a web dashboard, and from any phone or laptop connected to that network I can switch the LEDs manually or start an automatic cycle. No router or internet connection is needed.

A web server on a microcontroller and keeping the hardware logic responsive while it handles requests. This post documents how it works and what gave me trouble.


## Project Overview

The system has two parts:

- **Firmware** (C++, Arduino framework) that controls three LEDs and runs an HTTP server on port 80.
- **A browser dashboard** (HTML, CSS, JavaScript) served directly by the ESP32. It shows the current light and mode, and has buttons for control.

Two modes are available:

- **Manual:** choose Red, Yellow, Green or OFF.
- **Automatic:** a fixed cycle of Red (4 s), Green (4 s), Yellow (2 s), repeating.

This is a learning project and a demo of the concept. It is not meant to control real traffic.

## Hardware and Components

![Hardware components used in the project](/assets/img/post_img/traffic-light/components.jpg)
*Components before assembly.*

- **ESP32 development board (ESP-WROOM-32, 30-pin):** runs the firmware, hosts the Wi-Fi access point and web server.
- **Red, yellow and green LEDs:** the three signals.
- **330 Ω current-limiting resistors (3×):** one per LED, to limit the current through the LED and the GPIO pin. Colour code: orange, orange, brown, gold (330 Ω, ±5%).
- **Breadboard and jumper wires:** for wiring without soldering.

The software side is the Arduino IDE, the Arduino framework for ESP32, and the `WiFi.h` and `WebServer.h` libraries.

## Circuit Connections

Each LED's anode (+) connects to its GPIO pin. Its cathode (−) goes through a 330 Ω resistor to a common ground rail, which is connected to the ESP32's GND pin.

| LED    | ESP32 pin | LED (+) side | LED (−) side            |
|--------|-----------|--------------|-------------------------|
| Red    | GPIO 23   | GPIO 23      | 330 Ω resistor → GND rail |
| Yellow | GPIO 22   | GPIO 22      | 330 Ω resistor → GND rail |
| Green  | GPIO 21   | GPIO 21      | 330 Ω resistor → GND rail |

The firmware turns an LED on by setting its pin `HIGH`, so current flows from the GPIO pin through the LED and resistor to ground.

![Circuit diagram]/assets/img/post_img/traffic-light/circuit-diagram.png)
*Circuit diagram of the three LED connections.*

## System Architecture

![System architecture diagram](/assets/img/post_img/traffic-light/architecture.svg)
*How the browser, ESP32 and LEDs communicate.*

The path from a button press to a lit LED looks like this:

1. The ESP32 starts in access point mode (`WiFi.mode(WIFI_AP)`) and broadcasts the `TrafficLight` network.
2. A phone or laptop joins that network and opens `http://192.168.4.1`.
3. The ESP32's web server (port 80) returns the dashboard page.
4. The dashboard's JavaScript sends HTTP requests to the API endpoints.
5. The firmware's request handlers update the traffic light state.
6. `setLight()` writes to the GPIO pins, which light the LEDs.

Because the ESP32 is its own access point, the whole system works offline. The downside is that the device you use for control cannot be on the internet through the same Wi-Fi connection.

## Firmware Implementation

### State management

The firmware keeps two pieces of state, one for the current light and one for the mode:

```cpp
enum Light { RED_LIGHT, GREEN_LIGHT, YELLOW_LIGHT, OFF };
enum Mode  { AUTO, MANUAL };

Light currentLight = RED_LIGHT;
Mode currentMode = AUTO;
```

`setLight()` is the only function that touches the LEDs. It turns all three off, turns on the requested one, sets how long that state should last (4000 ms for red and green, 2000 ms for yellow) and records the time with `millis()`.

### Automatic mode with millis()

My first instinct for a traffic light was `delay()`, but `delay()` blocks the whole program. While the ESP32 sat in a 4-second delay, it could not answer browser requests. Instead, the loop checks how much time has passed:

```cpp
if (millis() - lastChange >= lightDuration) {
  // move to the next light: Red -> Green -> Yellow -> Red
}
```

`loop()` just calls `server.handleClient()` and `updateAuto()` repeatedly. The server stays responsive and the cycle advances whenever the duration has elapsed.

### Manual mode

Any manual command switches the mode to `MANUAL` and sets the chosen light. In manual mode `updateAuto()` returns immediately, so the light stays put until I choose something else or start automatic mode. Starting automatic mode resets the cycle to Red.

## Web Dashboard

![Web dashboard in the browser](/assets/img/post_img/traffic-light/web-dashboard.png)
*The dashboard served by the ESP32.*

The whole dashboard (HTML, CSS and JavaScript) is a single page stored in the firmware as a raw string literal in flash (`PROGMEM`) and sent with `server.send_P()`. The page has:

- a live traffic signal graphic whose bulbs light up to match the real LEDs,
- the current light name and a short description,
- the operating mode and the time remaining in the current state,
- buttons for Red, Yellow, Green, All Off and Start Automatic Mode,
- a connection indicator that turns red when requests fail.

The page talks to the ESP32 with the Fetch API. Commands are sent as `POST` requests with a form-encoded body:

```js
await fetch('/api/light', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: 'value=' + light
});
```

To keep the display current, the page calls `/api/status` every 700 ms with `setInterval`. This is plain periodic HTTP polling. It does not use WebSockets or server-sent events. After sending a command, the page also refreshes the status immediately so the UI doesn't wait for the next poll.

## HTTP API

| Method | Endpoint      | Purpose | Behavior |
|--------|---------------|---------|----------|
| GET    | `/`           | Serve the dashboard | Returns the HTML page. |
| POST   | `/api/light`  | Set the light manually | Expects `value` as `RED`, `YELLOW`, `GREEN` or `OFF`. Switches to manual mode and returns `200 OK`. Returns `400` if `value` is missing or invalid. |
| POST   | `/api/mode`   | Enable automatic mode | Expects `value=AUTO`. Resets to red, starts the cycle and returns `200`. Any other value returns `400`. |
| GET    | `/api/status` | Report current state | Returns JSON with `light`, `mode` and `remaining`. |

Example status response:

```json
{"light":"RED","mode":"AUTO","remaining":3}
```

`remaining` is in seconds, rounded up. It is `0` in manual mode or when the lights are off, and the dashboard shows `--` in those cases.

## Testing and Results

I tested the hardware and the dashboard separately, then together:

- **LEDs:** checked that each GPIO pin lights the correct color and that only one LED is on at a time.
- **Wi-Fi:** connected a phone and a laptop to `TrafficLight` and opened `http://192.168.4.1`.
- **Manual mode:** pressed each button and compared the physical LEDs with the dashboard graphic.
- **Automatic mode:** watched the Red, Green, Yellow sequence and compared the timing with the countdown on the dashboard.
- **Responsiveness:** pressed buttons during automatic mode to check that the server still responds while the cycle runs.


## Conclusion

The project does what I planned: the ESP32 hosts its own network and dashboard, manual and automatic modes both work, and the non-blocking timing keeps the web server responsive. It taught me a lot about HTTP on microcontrollers, state handling and how Arduino builds embedded web pages.

## Source Code

The full code is on GitHub: [alishgc/esp32-traffic-light-system](https://github.com/alishgc/esp32-traffic-light-system)