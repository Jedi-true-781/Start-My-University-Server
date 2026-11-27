package smp.teleport;

/**
 * Plain settings holder for the shared teleport engine, parsed from
 * teleportation.yml by the Bukkit-glue layer and passed in here as
 * primitives - keeps this class testable without touching
 * org.bukkit.configuration.*.
 */
public final class TeleportSettings {

    private final int countdownSeconds;
    private final boolean cancelOnMove;
    private final boolean cancelOnDamage;
    private final int combatTagDurationSeconds;
    private final int rtpRadiusBlocks;
    private final int rtpMaxAttempts;

    public TeleportSettings(int countdownSeconds, boolean cancelOnMove, boolean cancelOnDamage,
                             int combatTagDurationSeconds, int rtpRadiusBlocks, int rtpMaxAttempts) {
        if (countdownSeconds < 0) {
            throw new IllegalArgumentException("countdownSeconds must not be negative");
        }
        if (combatTagDurationSeconds < 0) {
            throw new IllegalArgumentException("combatTagDurationSeconds must not be negative");
        }
        if (rtpRadiusBlocks <= 0) {
            throw new IllegalArgumentException("rtpRadiusBlocks must be positive");
        }
        if (rtpMaxAttempts <= 0) {
            throw new IllegalArgumentException("rtpMaxAttempts must be positive");
        }
        this.countdownSeconds = countdownSeconds;
        this.cancelOnMove = cancelOnMove;
        this.cancelOnDamage = cancelOnDamage;
        this.combatTagDurationSeconds = combatTagDurationSeconds;
        this.rtpRadiusBlocks = rtpRadiusBlocks;
        this.rtpMaxAttempts = rtpMaxAttempts;
    }

    /** The project's documented default: a 5-second countdown, cancel on move/damage, no exploit window. */
    public static TeleportSettings defaults() {
        return new TeleportSettings(5, true, true, 15, 5000, 20);
    }

    public int getCountdownSeconds() {
        return countdownSeconds;
    }

    public boolean isCancelOnMove() {
        return cancelOnMove;
    }

    public boolean isCancelOnDamage() {
        return cancelOnDamage;
    }

    public int getCombatTagDurationSeconds() {
        return combatTagDurationSeconds;
    }

    public int getRtpRadiusBlocks() {
        return rtpRadiusBlocks;
    }

    public int getRtpMaxAttempts() {
        return rtpMaxAttempts;
    }
}
