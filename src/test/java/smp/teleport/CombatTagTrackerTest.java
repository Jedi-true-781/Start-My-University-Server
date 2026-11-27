package smp.teleport;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CombatTagTrackerTest {

    @Test
    void playerIsNotInCombatByDefault() {
        CombatTagTracker tracker = new CombatTagTracker(15_000);
        assertFalse(tracker.isInCombat(UUID.randomUUID(), 0));
    }

    @Test
    void markingCombatTagsThePlayerImmediately() {
        CombatTagTracker tracker = new CombatTagTracker(15_000);
        UUID player = UUID.randomUUID();

        tracker.markCombat(player, 1_000);

        assertTrue(tracker.isInCombat(player, 1_000));
    }

    @Test
    void combatTagExpiresAfterTheConfiguredDuration() {
        CombatTagTracker tracker = new CombatTagTracker(15_000);
        UUID player = UUID.randomUUID();

        tracker.markCombat(player, 1_000);

        assertTrue(tracker.isInCombat(player, 1_000 + 14_999));
        assertFalse(tracker.isInCombat(player, 1_000 + 15_000));
    }

    @Test
    void takingAnotherHitRefreshesTheTag() {
        CombatTagTracker tracker = new CombatTagTracker(15_000);
        UUID player = UUID.randomUUID();

        tracker.markCombat(player, 1_000);
        tracker.markCombat(player, 10_000);

        // Without the refresh this would already be expired (1000 + 15000 = 16000).
        assertTrue(tracker.isInCombat(player, 16_500));
    }

    @Test
    void remainingSecondsCountsDownAndHitsZeroAfterExpiry() {
        CombatTagTracker tracker = new CombatTagTracker(15_000);
        UUID player = UUID.randomUUID();

        tracker.markCombat(player, 0);

        assertEquals(15, tracker.remainingSeconds(player, 0));
        assertEquals(5, tracker.remainingSeconds(player, 10_000));
        assertEquals(0, tracker.remainingSeconds(player, 15_000));
    }

    @Test
    void clearRemovesTheTagEarly() {
        CombatTagTracker tracker = new CombatTagTracker(15_000);
        UUID player = UUID.randomUUID();

        tracker.markCombat(player, 0);
        tracker.clear(player);

        assertFalse(tracker.isInCombat(player, 0));
    }

    @Test
    void zeroDurationMeansCombatTaggingIsDisabled() {
        CombatTagTracker tracker = new CombatTagTracker(0);
        UUID player = UUID.randomUUID();

        tracker.markCombat(player, 0);

        assertFalse(tracker.isInCombat(player, 0));
    }

    @Test
    void negativeDurationIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> new CombatTagTracker(-1));
    }
}
