package com.server.teleport;

import java.util.UUID;

/**
 * A pending /tpa request from one player to another.
 */
public class TeleportRequest {

    private final UUID requester;
    private final UUID target;
    private final long expiresAt;

    public TeleportRequest(UUID requester, UUID target, long expiresAt) {
        this.requester = requester;
        this.target = target;
        this.expiresAt = expiresAt;
    }

    public UUID getRequester() {
        return requester;
    }

    public UUID getTarget() {
        return target;
    }

    public boolean isExpired() {
        return System.currentTimeMillis() > expiresAt;
    }
}
