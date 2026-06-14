export interface WSSendFn {
  (data: string): void;
}

export interface WSConnection {
  send: WSSendFn;
  close(): void;
}
