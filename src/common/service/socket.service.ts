import type { Server } from "socket.io";
import RedisService from "../../DB/connection.redis.js";

class SocketService {
    private io: Server | null = null;

    initialize(io: Server): void {
        this.io = io;
    }

    async emitToUser(userId: string, event: string, payload: unknown): Promise<void> {
        if (!this.io) return;

        try {
            const socketIds = await RedisService.getSocket(userId);
            for (const socketId of socketIds) {
                this.io.to(socketId).emit(event, payload);
            }
        } catch (error) {
            // Realtime delivery is best-effort; it must not roll back DB writes.
            console.error("Socket notification delivery failed:", error);
        }
    }
}

export default new SocketService();
