package smp.listeners;

import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.EntityDamageByEntityEvent;
import org.bukkit.event.entity.EntityDamageEvent;
import org.bukkit.event.player.PlayerMoveEvent;
import smp.teleport.CombatTagTracker;
import smp.teleport.TeleportService;

/**
 * Wires the shared teleport engine (smp.teleport) into real Bukkit
 * events: cancels a pending teleport countdown if the player moves or
 * takes any damage, and marks a player as "in combat" specifically on
 * PvP damage so every teleport command can refuse to let them escape a
 * fight. Bukkit-glue; reviewed by hand (see SafeLocationFinder's note -
 * same reasoning applies here).
 */
public class TeleportProtectionListener implements Listener {

    private final TeleportService teleportService;
    private final CombatTagTracker combatTagTracker;

    public TeleportProtectionListener(TeleportService teleportService, CombatTagTracker combatTagTracker) {
        this.teleportService = teleportService;
        this.combatTagTracker = combatTagTracker;
    }

    @EventHandler(ignoreCancelled = true)
    public void onMove(PlayerMoveEvent event) {
        if (event.getTo() == null) {
            return;
        }
        if (teleportService.hasPendingTeleport(event.getPlayer())) {
            teleportService.cancelIfMoved(event.getPlayer(), event.getFrom(), event.getTo());
        }
    }

    @EventHandler(ignoreCancelled = true)
    public void onDamage(EntityDamageEvent event) {
        if (!(event.getEntity() instanceof Player player)) {
            return;
        }

        if (event instanceof EntityDamageByEntityEvent damageByEntity
                && damageByEntity.getDamager() instanceof Player) {
            combatTagTracker.markCombat(player.getUniqueId(), System.currentTimeMillis());
        }

        if (teleportService.hasPendingTeleport(player)) {
            teleportService.cancelIfDamaged(player);
        }
    }
}
