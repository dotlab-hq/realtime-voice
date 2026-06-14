Goal
Build one OpenAI Realtime-compatible server with internal modules only, no extra package split.

Core flow
client -> transport -> protocol -> session -> audio buffer -> vad -> turn detection -> openai stt/tts/messages -> stream back

Folder plan

src/realtime/protocol/

event types
request/response schemas
OpenAI-compatible event mapping
validators / serializers

src/realtime/session/

session state
conversation state
active response tracking
interruption / cancel handling
config per connection

src/realtime/audio/

audio chunk normalization
sample rate conversion
PCM handling
buffer utilities
chunk alignment

src/realtime/transport/

WebSocket server
connect/disconnect lifecycle
send/receive event routing
heartbeat / ping
reconnect-safe session hooks

src/realtime/providers/

OpenAI STT adapter
OpenAI TTS adapter
OpenAI responses/messages adapter
future provider interfaces

src/internal/vad/

Silero loader
inference wrapper
score output
reset / warmup

src/internal/turn_detection/

speech start/end rules
silence thresholds
prefix padding
debounce / hangover logic

src/internal/buffering/

rolling audio buffer
pre-speech buffer
post-speech buffer
chunk queue

src/internal/audio_processing/

resampling
channel conversion
volume normalization
trimming / padding

src/server.ts

app bootstrap
config loading
route mount
server start

Missing pieces you will need

auth
rate limiting
logging
metrics
error handling
retries
config management
tests
examples
docs
env schema
deployment setup

Build order

protocol + session
websocket transport
audio buffer
Silero VAD
turn detection
OpenAI STT/TTS integration
interruption handling
tests + examples
hardening

Non-negotiable
Keep one public entry point, but isolate logic internally so provider swaps stay easy.