import { Redis } from "@upstash/redis";

import {
    UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN
} from "../config/config.service.js";

interface ISetValue {
    key: string;
    value: unknown;
    ttl?: number;
}

interface IExpire {
    key: string;
    ttl: number;
}

interface ISocket {
    userId: string;
    socketId: string;
}

export class RedisService {

    private readonly redis_client: Redis;

    constructor() {

        if (
            !UPSTASH_REDIS_REST_URL ||
            !UPSTASH_REDIS_REST_TOKEN
        ) {
            throw new Error("Upstash Redis credentials are missing.");
        }

        this.redis_client = new Redis({
            url: UPSTASH_REDIS_REST_URL,
            token: UPSTASH_REDIS_REST_TOKEN
        });

    }

    async connect(): Promise<void> {

        await this.redis_client.ping();

        console.log("Redis connected successfully 😘");

    }

    async disconnect(): Promise<void> {
        // REST connections do not require persistent disconnection.
    }

    private convertValue(value: unknown): string {

        if (typeof value === "string") {
            return value;
        }

        const result = JSON.stringify(value);

        if (result === undefined) {
            throw new Error("Invalid Redis value.");
        }

        return result;
    }

    async setValue({
        key,
        value,
        ttl
    }: ISetValue): Promise<string | null> {

        const mainValue = this.convertValue(value);

        return this.redis_client.set(
            key,
            mainValue,
            ttl !== undefined ? { ex: ttl } : {}
        );

    }

    async updateValue({
        key,
        value,
        ttl
    }: ISetValue): Promise<number> {

        const mainValue = this.convertValue(value);

        const result = await this.redis_client.set(
            key,
            mainValue,
            {
                xx: true,
                ...(ttl !== undefined ? { ex: ttl } : {})
            }
        );

        return result === "OK" ? 1 : 0;

    }

    async getValue(key: string): Promise<unknown> {

        const data = await this.redis_client.get<string>(key);

        if (data === null) {
            return null;
        }

        try {
            return JSON.parse(data);
        } catch {
            return data;
        }

    }

    async ttl(key: string): Promise<number> {

        return this.redis_client.ttl(key);

    }

    async expire({
        key,
        ttl
    }: IExpire): Promise<boolean> {

        const result = await this.redis_client.expire(key, ttl);

        return result > 0;

    }

    async deleteKey(key: string): Promise<number> {

        return this.redis_client.del(key);

    }

    async keys(prefix: string): Promise<string[]> {

        return this.redis_client.keys(`${prefix}*`);

    }

    async incr(key: string): Promise<number> {

        return this.redis_client.incr(key);

    }

    async addSocket({
        userId,
        socketId
    }: ISocket): Promise<number> {

        return this.redis_client.sadd(
            `socket:${userId}`,
            socketId
        );

    }

    async getSocket(userId: string): Promise<string[]> {

        return this.redis_client.smembers(
            `socket:${userId}`
        );

    }

    async removeSocket({
        userId,
        socketId
    }: ISocket): Promise<number> {

        return this.redis_client.srem(
            `socket:${userId}`,
            socketId
        );

    }

}

export default new RedisService();