package smp.teleport;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Tracks "this player was recently hit by another player" so every
 * teleport feature (homes, warps, spawn, hub, rtp, back, clan home) can
 * share one combat-tag check instead of each reimplementing it. Pure
 * logic, no Bukkit dependency - the actual "mark combat on damage" call
 * happens from a Bukkit event listener (smp.listeners.CombatListener),
 * which just calls into this class.
 */
public class CombatTagTracker {

    private final long tagDurationMillis;
    private final Map<UUID, Long> lastCombatAt = new ConcurrentHashMap<>();

    public CombatTagTracker(long tagDurationMillis) {
        if (tagDurationMillis < 0) {
            throw new IllegalArgumentException("tagDurationMillis must not be negative");
        }
        this.tagDurationMillis = tagDurationMillis;
    }

    /** Call this when a player takes damage from another player. */
    public void markCombat(UUID player, long now) {
        lastCombatAt.put(player, now);
    }

    public boolean isInCombat(UUID player, long now) {
        if (tagDurationMillis == 0) {
            return false;
        }
        Long taggedAt = lastCombatAt.get(player);
        if (taggedAt == null) {
            return false;
        }
        return (now - taggedAt) < tagDurationMillis;
    }

    /** How many whole seconds of combat-tag remain, or 0 if not tagged. */
    public long remainingSeconds(UUID player, long now) {
        Long taggedAt = lastCombatAt.get(player);
        if (taggedAt == null) {
            return 0;
        }
        long remainingMillis = tagDurationMillis - (now - taggedAt);
        return remainingMillis > 0 ? (remainingMillis + 999) / 1000 : 0;
    }

    public void clear(UUID player) {
        lastCombatAt.remove(player);
    }
}
