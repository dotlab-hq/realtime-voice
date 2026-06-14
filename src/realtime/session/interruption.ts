import type { RealtimeSession } from "@/realtime/session/session.js";
import type { ServerVadConfig } from "@/realtime/protocol/events.js";

export function handleSpeechStarted(session: RealtimeSession): void {
  session.sendServerEvent({ type: "input_audio_buffer.speech_started" });

  const td = session.config.turn_detection;
  const canInterrupt =
    td && "interrupt_response" in td && td.interrupt_response === true;

  if (canInterrupt && session.activeResponse.status === "in_progress") {
    session.activeResponse.cancel();
    session.sendServerEvent({
      type: "response.done",
      response: session.activeResponse.toResponseObject(),
    });
  }
}

export function handleSpeechStopped(session: RealtimeSession): void {
  session.sendServerEvent({ type: "input_audio_buffer.speech_stopped" });

  const td = session.config.turn_detection;
  const shouldCreate =
    !td || !("create_response" in td) || td.create_response !== false;

  if (shouldCreate) {
    session.createResponse();
  }
}
