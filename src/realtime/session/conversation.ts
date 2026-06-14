import type { ConversationItem } from "@/realtime/protocol/events.js";

const MAX_ITEMS = 100;

export class Conversation {
  private items: ConversationItem[] = [];

  add(item: ConversationItem, previousItemId?: string): ConversationItem {
    if (!item.id) {
      item.id = `item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }

    if (previousItemId === "root") {
      this.items.unshift(item);
    } else if (previousItemId) {
      const idx = this.items.findIndex((i) => i.id === previousItemId);
      if (idx === -1) throw new Error(`Item not found: ${previousItemId}`);
      this.items.splice(idx + 1, 0, item);
    } else {
      this.items.push(item);
    }

    while (this.items.length > MAX_ITEMS) {
      this.items.shift();
    }

    return item;
  }

  getById(id: string): ConversationItem | undefined {
    return this.items.find((i) => i.id === id);
  }

  getItems(): ConversationItem[] {
    return this.items;
  }

  truncate(itemId: string, contentIndex: number, audioEndMs: number): boolean {
    const item = this.getById(itemId);
    if (!item || item.type !== "message" || item.role !== "assistant") return false;

    const content = item.content as Array<{ type: string; data?: string }>;
    if (content[contentIndex]?.type === "audio") {
      content[contentIndex].data = undefined;
    }

    // Clear transcript on text content
    const textContent = content.find((c) => c.type === "text") as { text?: string } | undefined;
    if (textContent) textContent.text = undefined;

    return true;
  }

  delete(itemId: string): boolean {
    const idx = this.items.findIndex((i) => i.id === itemId);
    if (idx === -1) return false;
    this.items.splice(idx, 1);
    return true;
  }

  clear(): void {
    this.items = [];
  }
}
